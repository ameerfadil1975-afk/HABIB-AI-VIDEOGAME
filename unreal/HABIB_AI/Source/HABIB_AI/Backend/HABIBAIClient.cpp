#include "Backend/HABIBAIClient.h"
#include "HABIB_AI.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

void UHABIBAIClient::SendChat(const FString& Message, const FString& Language, const FString& HistoryJson, TFunction<void(bool, const FString&)> OnDone)
{
    const FString Url = BackendBaseUrl + TEXT("/api/ai/chat");

    TSharedRef<IJsonObject> Root = MakeShared<FJsonObject>();
    Root->SetStringField(TEXT("message"), Message);
    Root->SetStringField(TEXT("lang"), Language == TEXT("ar") ? TEXT("ar") : TEXT("en"));

    // Parse optional history JSON array. Invalid history is ignored (server validates too).
    TArray<TSharedPtr<FJsonValue>> History;
    if (!HistoryJson.IsEmpty())
    {
        TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(HistoryJson);
        FJsonSerializer::Deserialize(Reader, History);
    }
    Root->SetArrayField(TEXT("history"), History);

    FString Body;
    TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Body);
    FJsonSerializer::Serialize(Root, Writer);

    TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
    Request->SetURL(Url);
    Request->SetVerb(TEXT("POST"));
    Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
    Request->SetContentAsString(Body);
    Request->SetTimeout(15.f);

    // The callback is copied into the lambda so the request can finish after this object is gone.
    Request->OnProcessRequestComplete().BindLambda(
        [OnDone = MoveTemp(OnDone)](FHttpRequestPtr, FHttpResponsePtr Response, bool bConnected)
        {
            if (!bConnected || !Response.IsValid() || Response->GetResponseCode() != 200)
            {
                if (OnDone) OnDone(false, TEXT(""));
                return;
            }
            TSharedPtr<FJsonObject> Json;
            TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Response->GetContentAsString());
            if (!FJsonSerializer::Deserialize(Reader, Json) || !Json.IsValid())
            {
                if (OnDone) OnDone(false, TEXT(""));
                return;
            }
            FString Reply;
            Json->TryGetStringField(TEXT("reply"), Reply);
            if (OnDone) OnDone(!Reply.IsEmpty(), Reply);
        });

    if (!Request->ProcessRequest())
    {
        if (OnDone) OnDone(false, TEXT(""));
    }
}
