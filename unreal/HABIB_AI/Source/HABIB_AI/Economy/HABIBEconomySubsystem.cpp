#include "Economy/HABIBEconomySubsystem.h"
#include "Core/HABIBGameInstance.h"
#include "SaveSystem/HABIBSaveGame.h"
#include "Engine/GameInstance.h"

UHABIBSaveGame* UHABIBEconomySubsystem::GetSave() const
{
    const UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>();
    return GI ? GI->GetSave() : nullptr;
}

int32 UHABIBEconomySubsystem::GetCoins() const
{
    const UHABIBSaveGame* Save = GetSave();
    return Save ? Save->Coins : 0;
}

void UHABIBEconomySubsystem::AddCoins(int32 Amount)
{
    UHABIBSaveGame* Save = GetSave();
    if (!Save || Amount == 0) return;
    Save->Coins = FMath::Max(0, Save->Coins + Amount);
    OnCoinsChanged.Broadcast(Save->Coins);
}

bool UHABIBEconomySubsystem::SpendCoins(int32 Cost)
{
    UHABIBSaveGame* Save = GetSave();
    if (!Save || Cost < 0 || Save->Coins < Cost) return false;
    Save->Coins -= Cost;
    OnCoinsChanged.Broadcast(Save->Coins);
    return true;
}

void UHABIBEconomySubsystem::AddXp(int32 Amount)
{
    UHABIBSaveGame* Save = GetSave();
    if (!Save || Amount <= 0) return;
    Save->Xp += Amount;
    bool bLeveled = false;
    while (Save->Xp >= UHABIBGameInstance::XpForLevel(Save->Level))
    {
        Save->Xp -= UHABIBGameInstance::XpForLevel(Save->Level);
        Save->Level += 1;
        bLeveled = true;
    }
    if (bLeveled)
    {
        OnLevelChanged.Broadcast(Save->Level, Save->Xp);
    }
}
