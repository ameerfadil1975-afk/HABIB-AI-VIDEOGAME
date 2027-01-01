#include "Core/HABIBGameInstance.h"
#include "SaveSystem/HABIBSaveGame.h"
#include "HABIB_AI.h"
#include "Kismet/GameplayStatics.h"

const FString UHABIBGameInstance::SlotName = TEXT("HABIBSave");

void UHABIBGameInstance::Init()
{
    Super::Init();
    LoadGame();
}

void UHABIBGameInstance::CreateNewGame()
{
    Save = Cast<UHABIBSaveGame>(UGameplayStatics::CreateSaveGameObject(UHABIBSaveGame::StaticClass()));
    if (!Save) return;
    Save->Coins = 30;
    Save->CafeInventory = { {TEXT("dough"), 6}, {TEXT("meat"), 6}, {TEXT("cheese"), 6}, {TEXT("bun"), 6},
                            {TEXT("tea"), 8}, {TEXT("coffee"), 8}, {TEXT("milk"), 8}, {TEXT("sugar"), 8} };
    Save->CafePrices = { {TEXT("lahmajun"), 8}, {TEXT("bun"), 5}, {TEXT("milktea"), 4}, {TEXT("whitecoffee"), 4} };
    WriteSave();
}

bool UHABIBGameInstance::LoadGame()
{
    if (!UGameplayStatics::DoesSaveGameExist(SlotName, UserIndex)) return false;
    Save = Cast<UHABIBSaveGame>(UGameplayStatics::LoadGameFromSlot(SlotName, UserIndex));
    return Save != nullptr;
}

void UHABIBGameInstance::WriteSave()
{
    if (Save)
    {
        UGameplayStatics::SaveGameToSlot(Save, SlotName, UserIndex);
    }
}

bool UHABIBGameInstance::HasSave() const
{
    return Save != nullptr;
}
