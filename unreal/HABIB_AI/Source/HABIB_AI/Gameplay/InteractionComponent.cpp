#include "Gameplay/InteractionComponent.h"
#include "Characters/HABIBInteractable.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/Actor.h"

UInteractionComponent::UInteractionComponent()
{
    PrimaryComponentTick.bCanEverTick = true;
    PrimaryComponentTick.TickInterval = 0.1f;
}

void UInteractionComponent::TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction)
{
    Super::TickComponent(DeltaTime, TickType, ThisTickFunction);
    RefreshFocus();
}

void UInteractionComponent::RefreshFocus()
{
    AActor* Owner = GetOwner();
    UWorld* World = GetWorld();
    if (!Owner || !World) return;

    AActor* Best = nullptr;
    float BestDistSq = Radius * Radius;
    const FVector Origin = Owner->GetActorLocation();

    for (TActorIterator<AActor> It(World); It; ++It)
    {
        AActor* Candidate = *It;
        if (!Candidate || Candidate == Owner || !Candidate->Implements<UHABIBInteractable>()) continue;
        const float DistSq = FVector::DistSquared(Origin, Candidate->GetActorLocation());
        if (DistSq <= BestDistSq)
        {
            BestDistSq = DistSq;
            Best = Candidate;
        }
    }

    if (Best != FocusActor.Get())
    {
        FocusActor = Best;
        OnFocusChanged.Broadcast(Best);
    }
}

FText UInteractionComponent::GetFocusText() const
{
    AActor* Actor = FocusActor.Get();
    if (!Actor) return FText::GetEmpty();
    return IHABIBInteractable::Execute_GetInteractionText(Actor);
}

bool UInteractionComponent::TryInteract()
{
    AActor* Actor = FocusActor.Get();
    AActor* Owner = GetOwner();
    if (!Actor || !Owner) return false;
    IHABIBInteractable::Execute_Interact(Actor, Owner);
    return true;
}
