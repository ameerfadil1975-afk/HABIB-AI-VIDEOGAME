#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "HABIBMissionSubsystem.generated.h"

UENUM(BlueprintType)
enum class EHABIBMissionCategory : uint8
{
    Learning,
    Business,
    Community
};

USTRUCT(BlueprintType)
struct FHABIBMissionDef
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString Id;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) EHABIBMissionCategory Category = EHABIBMissionCategory::Learning;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Title;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Description;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 Difficulty = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 RewardXp = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 RewardCoins = 0;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FHABIBMissionCompleted, FString, MissionId);

/**
 * Mission registry and progress. Load mission rows from a DataTable into the registry on startup
 * (see Documentation/Development/UNREAL_PROJECT_GUIDE.md). Rewards are granted only here.
 */
UCLASS()
class HABIB_AI_API UHABIBMissionSubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UPROPERTY(BlueprintAssignable, Category = "HABIB|Missions")
    FHABIBMissionCompleted OnMissionCompleted;

    UFUNCTION(BlueprintCallable, Category = "HABIB|Missions")
    void RegisterMission(const FHABIBMissionDef& Def);

    UFUNCTION(BlueprintCallable, Category = "HABIB|Missions")
    bool CompleteMission(const FString& MissionId);

    UFUNCTION(BlueprintPure, Category = "HABIB|Missions")
    bool IsCompleted(const FString& MissionId) const;

    UFUNCTION(BlueprintPure, Category = "HABIB|Missions")
    TArray<FHABIBMissionDef> GetAllMissions() const;

private:
    UPROPERTY()
    TMap<FString, FHABIBMissionDef> Registry;
};
