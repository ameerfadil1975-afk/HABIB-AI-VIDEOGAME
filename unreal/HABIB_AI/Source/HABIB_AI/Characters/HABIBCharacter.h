#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "HABIBCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UInteractionComponent;
class UInputMappingContext;
class UInputAction;
struct FInputActionValue;

/**
 * Player-controlled HABIB character. The mesh, materials and Anim Blueprint are assigned in the
 * BP_HABIBCharacter Blueprint (see the Unreal project guide). Enhanced Input actions and the mapping
 * context are assets created in the editor and bound here.
 */
UCLASS()
class HABIB_AI_API AHABIBCharacter : public ACharacter
{
    GENERATED_BODY()

public:
    AHABIBCharacter();

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "HABIB|Camera")
    TObjectPtr<USpringArmComponent> CameraBoom;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "HABIB|Camera")
    TObjectPtr<UCameraComponent> FollowCamera;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "HABIB|Interaction")
    TObjectPtr<UInteractionComponent> Interaction;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Movement")
    float WalkSpeed = 520.f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Movement")
    float RunSpeed = 860.f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Input")
    TObjectPtr<UInputMappingContext> DefaultMappingContext;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Input")
    TObjectPtr<UInputAction> MoveAction;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Input")
    TObjectPtr<UInputAction> LookAction;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Input")
    TObjectPtr<UInputAction> JumpAction;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HABIB|Input")
    TObjectPtr<UInputAction> InteractAction;

    UFUNCTION(BlueprintCallable, Category = "HABIB|Interaction")
    void DoInteract();

    UFUNCTION(BlueprintCallable, Category = "HABIB|Movement")
    void SetRunning(bool bRun) { bIsRunning = bRun; }

protected:
    virtual void BeginPlay() override;
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

    void Move(const FInputActionValue& Value);
    void Look(const FInputActionValue& Value);
    void OnJumpStarted();
    void OnJumpEnded();

    virtual void Tick(float DeltaSeconds) override;

private:
    bool bIsRunning = false;
    FVector LastLocation = FVector::ZeroVector;
};
