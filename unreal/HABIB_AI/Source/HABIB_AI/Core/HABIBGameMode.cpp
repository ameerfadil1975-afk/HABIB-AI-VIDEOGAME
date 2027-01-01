#include "Core/HABIBGameMode.h"
#include "Core/HABIBGameInstance.h"
#include "Characters/HABIBCharacter.h"
#include "Missions/HABIBMissionSubsystem.h"
#include "HABIB_AI.h"
#include "Engine/DataTable.h"

AHABIBGameMode::AHABIBGameMode()
{
    DefaultPawnClass = AHABIBCharacter::StaticClass();
}

void AHABIBGameMode::StartPlay()
{
    Super::StartPlay();
    SeedMissions();

    if (UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>())
    {
        if (!GI->HasSave())
        {
            GI->CreateNewGame();
        }
    }
}

void AHABIBGameMode::SeedMissions()
{
    UGameInstance* GI = GetGameInstance();
    UHABIBMissionSubsystem* Missions = GI ? GI->GetSubsystem<UHABIBMissionSubsystem>() : nullptr;
    if (!Missions) return;

    if (MissionTable)
    {
        for (const TPair<FName, uint8*>& Row : MissionTable->GetRowMap())
        {
            if (const FHABIBMissionDef* Def = reinterpret_cast<const FHABIBMissionDef*>(Row.Value))
            {
                Missions->RegisterMission(*Def);
            }
        }
    }
    else
    {
        UE_LOG(LogHabib, Warning, TEXT("MissionTable is not set on the game mode. Assign DT_Missions in the Blueprint."));
    }
}
