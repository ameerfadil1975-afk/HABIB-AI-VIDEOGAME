#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "InteractionComponent.generated.h"

class USphereComponent;

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FHABIBFocusChanged, AActor*, FocusActor);

/**
 * Finds the nearest IHABIBInteractable inside a radius and triggers it.
 * Reusable on any pawn. Put this component on the player character Blueprint, not gameplay logic.
 */
UCLASS(ClassGroup = (HABIB), meta = (BlueprintSpawnableComponent))
class HABIB_AI_API UInteractionComponent : public UActorComponent
{
    GENERATED_BODY()

public:
    UInteractionComponent();

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Interaction")
    float Radius = 260.f;

    UPROPERTY(BlueprintAssignable, Category = "Interaction")
    FHABIBFocusChanged OnFocusChanged;

    UFUNCTION(BlueprintCallable, Category = "Interaction")
    bool TryInteract();

    UFUNCTION(BlueprintPure, Category = "Interaction")
    AActor* GetFocusActor() const { return FocusActor.Get(); }

    UFUNCTION(BlueprintPure, Category = "Interaction")
    FText GetFocusText() const;

protected:
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;

private:
    TWeakObjectPtr<AActor> FocusActor;
    void RefreshFocus();
};
