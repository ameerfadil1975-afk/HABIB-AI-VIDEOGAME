#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "HABIBEconomySubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FHABIBCoinsChanged, int32, NewCoins);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FHABIBLevelChanged, int32, NewLevel, int32, RemainingXp);

/** Virtual currency and experience. Coins are simulation-only and have no real value. */
UCLASS()
class HABIB_AI_API UHABIBEconomySubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UPROPERTY(BlueprintAssignable, Category = "HABIB|Economy")
    FHABIBCoinsChanged OnCoinsChanged;

    UPROPERTY(BlueprintAssignable, Category = "HABIB|Economy")
    FHABIBLevelChanged OnLevelChanged;

    UFUNCTION(BlueprintPure, Category = "HABIB|Economy")
    int32 GetCoins() const;

    UFUNCTION(BlueprintCallable, Category = "HABIB|Economy")
    void AddCoins(int32 Amount);

    /** Returns false when the player cannot afford the cost. */
    UFUNCTION(BlueprintCallable, Category = "HABIB|Economy")
    bool SpendCoins(int32 Cost);

    UFUNCTION(BlueprintCallable, Category = "HABIB|Progression")
    void AddXp(int32 Amount);

private:
    class UHABIBSaveGame* GetSave() const;
};
