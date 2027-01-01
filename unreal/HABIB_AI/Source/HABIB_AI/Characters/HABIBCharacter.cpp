#include "Characters/HABIBCharacter.h"
#include "Gameplay/InteractionComponent.h"
#include "Core/HABIBGameInstance.h"
#include "SaveSystem/HABIBSaveGame.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "InputActionValue.h"
#include "Engine/LocalPlayer.h"

AHABIBCharacter::AHABIBCharacter()
{
    PrimaryActorTick.bCanEverTick = true;

    GetCapsuleComponent()->InitCapsuleSize(34.f, 86.f);
    bUseControllerRotationPitch = false;
    bUseControllerRotationYaw = false;
    bUseControllerRotationRoll = false;

    UCharacterMovementComponent* Move = GetCharacterMovement();
    Move->bOrientRotationToMovement = true;
    Move->RotationRate = FRotator(0.f, 540.f, 0.f);
    Move->MaxWalkSpeed = WalkSpeed;
    Move->JumpZVelocity = 520.f;
    Move->AirControl = 0.35f;
    Move->GravityScale = 1.4f;

    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(RootComponent);
    CameraBoom->TargetArmLength = 620.f;
    CameraBoom->bUsePawnControlRotation = true;
    CameraBoom->SetRelativeRotation(FRotator(-22.f, 0.f, 0.f));

    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;

    Interaction = CreateDefaultSubobject<UInteractionComponent>(TEXT("Interaction"));
}

void AHABIBCharacter::BeginPlay()
{
    Super::BeginPlay();

    if (APlayerController* PC = Cast<APlayerController>(GetController()))
    {
        if (UEnhancedInputLocalPlayerSubsystem* Subsystem = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
        {
            if (DefaultMappingContext)
            {
                Subsystem->AddMappingContext(DefaultMappingContext, 0);
            }
        }
    }

    // Restore saved location.
    if (const UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>())
    {
        if (const UHABIBSaveGame* Save = GI->GetSave())
        {
            SetActorLocation(Save->PlayerLocation, false, nullptr, ETeleportType::TeleportPhysics);
        }
    }
}

void AHABIBCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);

    if (UEnhancedInputComponent* Input = Cast<UEnhancedInputComponent>(PlayerInputComponent))
    {
        if (MoveAction) Input->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AHABIBCharacter::Move);
        if (LookAction) Input->BindAction(LookAction, ETriggerEvent::Triggered, this, &AHABIBCharacter::Look);
        if (JumpAction)
        {
            Input->BindAction(JumpAction, ETriggerEvent::Started, this, &AHABIBCharacter::OnJumpStarted);
            Input->BindAction(JumpAction, ETriggerEvent::Completed, this, &AHABIBCharacter::OnJumpEnded);
        }
        if (InteractAction) Input->BindAction(InteractAction, ETriggerEvent::Started, this, &AHABIBCharacter::DoInteract);
    }
}

void AHABIBCharacter::Move(const FInputActionValue& Value)
{
    const FVector2D Axis = Value.Get<FVector2D>();
    if (!Controller) return;
    const FRotator YawRotation(0.f, Controller->GetControlRotation().Yaw, 0.f);
    const FVector Forward = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::X);
    const FVector Right = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::Y);
    AddMovementInput(Forward, Axis.Y);
    AddMovementInput(Right, Axis.X);
}

void AHABIBCharacter::Look(const FInputActionValue& Value)
{
    const FVector2D Axis = Value.Get<FVector2D>();
    AddControllerYawInput(Axis.X);
    AddControllerPitchInput(Axis.Y);
}

void AHABIBCharacter::OnJumpStarted() { Jump(); }
void AHABIBCharacter::OnJumpEnded() { StopJumping(); }
void AHABIBCharacter::DoInteract() { if (Interaction) Interaction->TryInteract(); }

void AHABIBCharacter::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);

    // Keep movement speed in sync with walk/run state (run is toggled from the HUD or by holding the run button).
    if (UCharacterMovementComponent* Move = GetCharacterMovement())
    {
        Move->MaxWalkSpeed = bIsRunning ? RunSpeed : WalkSpeed;
    }

    // Track distance for the "Explore HABIB World" mission.
    if (DeltaSeconds > 0.f)
    {
        const float Moved = FVector::DistSquared(GetActorLocation(), LastLocation) > 0.f
            ? FVector::Dist(GetActorLocation(), LastLocation) : 0.f;
        LastLocation = GetActorLocation();
        if (Moved > 0.1f && Moved < 200.f)
        {
            if (UHABIBGameInstance* GI = GetGameInstance<UHABIBGameInstance>())
            {
                if (UHABIBSaveGame* Save = GI->GetSave())
                {
                    Save->DistanceWalked += Moved / 100.f; // cm -> m
                }
            }
        }
    }
}
