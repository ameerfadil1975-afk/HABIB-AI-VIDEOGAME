#pragma once

#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "HABIBInteractable.generated.h"

UINTERFACE(MinimalAPI, Blueprintable)
class UHABIBInteractable : public UInterface
{
    GENERATED_BODY()
};

/** Implement on any actor or Blueprint the player can interact with (doors, labs, NPCs, café stations). */
class HABIB_AI_API IHABIBInteractable
{
    GENERATED_BODY()

public:
    /** Called when the player presses Interact near the actor. */
    UFUNCTION(BlueprintNativeEvent, BlueprintCallable, Category = "HABIB|Interaction")
    void Interact(AActor* Interactor);

    /** Text shown in the interaction prompt (already localized). */
    UFUNCTION(BlueprintNativeEvent, BlueprintCallable, Category = "HABIB|Interaction")
    FText GetInteractionText() const;
};
