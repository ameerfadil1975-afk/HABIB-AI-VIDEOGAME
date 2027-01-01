#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "HABIBGameMode.generated.h"

class UDataTable;

/** Base game mode. Loads the mission table into the mission subsystem on start. */
UCLASS()
class HABIB_AI_API AHABIBGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    AHABIBGameMode();

    /** DataTable row struct: FHABIBMissionDef. Assignment: Content/Missions/DT_Missions. */
    UPROPERTY(EditDefaultsOnly, Category = "HABIB|Missions")
    TObjectPtr<UDataTable> MissionTable;

    virtual void StartPlay() override;

protected:
    void SeedMissions();
};
