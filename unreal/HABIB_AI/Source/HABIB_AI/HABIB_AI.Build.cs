using UnrealBuildTool;

public class HABIB_AI : ModuleRules
{
    public HABIB_AI(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

        PublicDependencyModuleNames.AddRange(new[]
        {
            "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput",
            "HTTP", "Json", "JsonUtilities", "UMG", "Slate", "SlateCore"
        });

        PrivateDependencyModuleNames.AddRange(new[] { "DeveloperSettings" });
    }
}
