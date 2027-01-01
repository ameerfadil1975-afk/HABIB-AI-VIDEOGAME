#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "HABIBSaveGame.generated.h"

/** Local save data for HABIB World. Mirrors the web MVP save schema. */
UCLASS()
class HABIB_AI_API UHABIBSaveGame : public USaveGame
{
    GENERATED_BODY()

public:
    UPROPERTY() int32 SaveVersion = 1;
    UPROPERTY() FString PlayerName;
    UPROPERTY() FString Language = TEXT("en");
    UPROPERTY() int32 Level = 1;
    UPROPERTY() int32 Xp = 0;
    UPROPERTY() int32 Coins = 30;
    UPROPERTY() FVector PlayerLocation = FVector(500.f, 700.f, 0.f);
    UPROPERTY() TMap<FString, int32> Skills;
    UPROPERTY() TMap<FString, int32> LabProgress;   // lab id -> passed (0/1)
    UPROPERTY() TArray<FString> CompletedMissions;
    UPROPERTY() TArray<FString> Achievements;
    UPROPERTY() TMap<FString, int32> CafeInventory;
    UPROPERTY() TMap<FString, int32> CafePrices;
    UPROPERTY() bool bCafeOpen = false;
    UPROPERTY() int32 CafeLevel = 1;
    UPROPERTY() int32 CafeSales = 0;
    UPROPERTY() int32 CafeExpenses = 0;
    UPROPERTY() int32 CafeOrdersServed = 0;
    UPROPERTY() int32 CafeSatisfaction = 100;
    UPROPERTY() int32 ChallengesPassed = 0;
    UPROPERTY() int32 AiChats = 0;
    UPROPERTY() float DistanceWalked = 0.f;
};
