#include "Missions/HABIBMissionSubsystem.h"
#include "Core/HABIBGameInstance.h"
#include "SaveSystem/HABIBSaveGame.h"
#include "Economy/HABIBEconomySubsystem.h"
#include "Engine/GameInstance.h"

void UHABIBMissionSubsystem::RegisterMission(const FHABIBMissionDef& Def)
{
    if (!Def.Id.IsEmpty())
    {
        Registry.Add(Def.Id, Def);
    }
}

bool UHABIBMissionSubsystem::IsCompleted(const FString& MissionId) const
{
    const UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>();
    const UHABIBSaveGame* Save = GI ? GI->GetSave() : nullptr;
    return Save && Save->CompletedMissions.Contains(MissionId);
}

bool UHABIBMissionSubsystem::CompleteMission(const FString& MissionId)
{
    UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>();
    UHABIBSaveGame* Save = GI ? GI->GetSave() : nullptr;
    const FHABIBMissionDef* Def = Registry.Find(MissionId);
    if (!Save || !Def || Save->CompletedMissions.Contains(MissionId)) return false;

    Save->CompletedMissions.Add(MissionId);
    if (UHABIBEconomySubsystem* Economy = GI->GetSubsystem<UHABIBEconomySubsystem>())
    {
        Economy->AddXp(Def->RewardXp);
        Economy->AddCoins(Def->RewardCoins);
    }
    GI->WriteSave();
    OnMissionCompleted.Broadcast(MissionId);
    return true;
}

TArray<FHABIBMissionDef> UHABIBMissionSubsystem::GetAllMissions() const
{
    TArray<FHABIBMissionDef> Out;
    Registry.GenerateValueArray(Out);
    return Out;
}
