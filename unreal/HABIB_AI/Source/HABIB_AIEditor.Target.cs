using UnrealBuildTool;

public class HABIB_AIEditorTarget : TargetRules
{
    public HABIB_AIEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HABIB_AI");
    }
}
