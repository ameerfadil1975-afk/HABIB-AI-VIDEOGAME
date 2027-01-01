using UnrealBuildTool;

public class HABIB_AITarget : TargetRules
{
    public HABIB_AITarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HABIB_AI");
    }
}
