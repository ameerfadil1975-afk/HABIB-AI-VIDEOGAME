#pragma once

#include "CoreMinimal.h"
#include "Engine/GameInstance.h"
#include "HABIBGameInstance.generated.h"

class UHABIBSaveGame;

/**
 * Owns the persistent save object. All gameplay systems read and write through it.
 * Blueprint access: Get HABIB Game Instance -> Save Game / Write Save.
 */
UCLASS()
class HABIB_AI_API UHABIBGameInstance : public UGameInstance
{
    GENERATED_BODY()

public:
    virtual void Init() override;

    UFUNCTION(BlueprintCallable, Category = "HABIB|Save")
    void CreateNewGame();

    UFUNCTION(BlueprintCallable, Category = "HABIB|Save")
    bool LoadGame();

    UFUNCTION(BlueprintCallable, Category = "HABIB|Save")
    void WriteSave();

    UFUNCTION(BlueprintPure, Category = "HABIB|Save")
    UHABIBSaveGame* GetSave() const { return Save; }

    UFUNCTION(BlueprintPure, Category = "HABIB|Save")
    bool HasSave() const;

    /** XP needed to go from Level to Level + 1. Same curve as the web MVP. */
    UFUNCTION(BlueprintPure, Category = "HABIB|Progression")
    static int32 XpForLevel(int32 InLevel) { return 60 + (InLevel - 1) * 40; }

protected:
    UPROPERTY()
    TObjectPtr<UHABIBSaveGame> Save;

    static const FString SlotName;
    static constexpr int32 UserIndex = 0;
};
