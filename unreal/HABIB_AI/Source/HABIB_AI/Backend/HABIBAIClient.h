#pragma once

#include "CoreMinimal.h"
#include "UObject/Object.h"
#include "HABIBAIClient.generated.h"
;

/**
 * Provider-independent client for the HABIB AI backend.
 * The client only knows the backend URL. API keys live on the server, never in the game.
 * Change AI provider on the server without touching the game.
 */
UCLASS(BlueprintType)
class HABIB_AI_API UHABIBAIClient : public UObject
{
    GENERATED_BODY()

public:
    /** Base URL of the secure backend, e.g. https://api.habibworld.example (no trailing slash). */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|AI")
    FString BackendBaseUrl = TEXT("http://127.0.0.1:8787");

    /**
     * Sends one chat message. History is a JSON array of {"role":"user|assistant","text":"..."}.
     * Calls OnDone on the game thread with success flag and reply text.
     * Plain C++ API so the game thread callback can be any callable (bind a Blueprint-implemented
     * event inside a thin Blueprint-callable wrapper if Blueprints need it).
     */
    void SendChat(const FString& Message, const FString& Language, const FString& HistoryJson, TFunction<void(bool, const FString&)> OnDone);
};
