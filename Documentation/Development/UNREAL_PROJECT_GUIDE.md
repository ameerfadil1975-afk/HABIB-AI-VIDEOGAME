# Unreal Engine Project Guide

> **Status: source only.** The C++ in `unreal/HABIB_AI/Source` was written without an Unreal Engine
> installation and has **not been compiled**. Expect to fix small API differences for your engine version.
> The `EngineAssociation` in `HABIB_AI.uproject` is set to `5.6`; change it to your installed 5.x version
> (including 5.9 if that is what you installed) before you generate project files.

## 1. Open the project

1. Install Unreal Engine 5.x with C++ support and Visual Studio 2022 (Desktop C++ workload) or Rider.
2. Copy/unzip the repository, then right-click `unreal/HABIB_AI/HABIB_AI.uproject` → **Generate Visual Studio project files**.
3. Open the `.uproject`, let it compile `HABIB_AIEditor`, then open it again.
4. Create the maps and assets below in the editor. Binary `.uasset`/`.umap` files are not in this repo.

## 2. Content checklist (create in the editor)

### Characters (`Content/Characters/HABIB`)
- Skeletal mesh `SK_HABIB` matching the official reference sheet: black cap, royal-blue top, purple patterned trousers, dark eyes.
- Materials: `M_HABIB_Skin`, `M_HABIB_Shirt`, `M_HABIB_Cap`, `M_HABIB_PantsPattern` (pattern texture, 1024² mobile, ASTC).
- LODs: LOD0 full, LOD1 60%, LOD2 35%, LOD3 billboard optional. Import mobile textures with ASTC compression.
- Animation Blueprint `ABP_HABIB` with a state machine: Idle, Walk, Run, Jump/InAir, Wave, Talk, Think, Cheer, Learn, Work, Reactions.
- Animation montages/slots for greeting, talking, celebrating.
- `BP_HABIBCharacter` (parent: `AHABIBCharacter`): assign `SK_HABIB`, `ABP_HABIB`, and the Enhanced Input assets.
- `BP_HABIB_NPC` (parent: `AHABIBCharacter` with AI controller) uses the same skeletal mesh and materials.

### Input (`Content/Input`)
- `IMC_HABIB` (keyboard/mouse), `IMC_HABIB_Touch` (virtual joystick + touch look + jump/interact buttons).
- Actions: `IA_Move` (Vector2D), `IA_Look` (Vector2D), `IA_Jump` (bool), `IA_Interact` (bool).
- Assign them to `BP_HABIBCharacter` default values.

### Interactables (`Content/Academy`, `Content/CoffeeKitchen`, `Content/HABIB_AI`)
- `BP_AcademyDoor`, `BP_MathStation`, `BP_EnglishStation`, `BP_ComputerStation`, `BP_DesignStation`: implement
  `HABIBInteractable` (`Interact`, `GetInteractionText`), open the matching UMG widget.
- `BP_CafeStation`, `BP_CafeDoor`, `BP_HABIB_AIMentor`: implement `HABIBInteractable`. The mentor opens
  `WBP_HABIBAI_Chat` and calls `UHABIBAIClient::SendChat` with the backend URL.
- Add `UInteractionComponent` to the character (already in C++ constructor).

### UI (`Content/UI`) — UMG widgets
- `WBP_MainMenu` (Start, Continue, World Select, Profile, Achievements, Settings, Language, Exit)
- `WBP_HUD` (level, XP, coins, current mission, prompt, map button, touch buttons)
- `WBP_Academy`, `WBP_Quiz`, `WBP_Cafe`, `WBP_Dashboard`, `WBP_HABIBAI_Chat`, `WBP_Profile`,
  `WBP_Achievements`, `WBP_Settings`
- `WBP_Root`: add a `WidgetSwitcher` or overlay; set flow direction `RightToLeft` when `Lang == ar`.

### Data (`Content/Missions`)
- `DT_Missions` with row struct `FHABIBMissionDef`, rows matching the 8 missions in `GAME_DESIGN.md`.
- Assign `DT_Missions` to `BP_HABIBGameMode` → `Mission Table`. Set `BP_HABIBGameMode` as the game mode and
  `UHABIBGameInstance` as the game instance class (already in `DefaultEngine.ini`).

### World (`Content/Environments`)
- `HABIBWorld.umap` (name must match `DefaultEngine.ini`): compact town with modular kit — plaza, academy,
  café, AI center, home, marketplace/community shells. Android target: keep draw calls low, use instanced static
  meshes for trees/lamps, baked or station-safe lighting, no Lumen/Nanite requirement on mobile.

## 3. Localization

- Window → Localization → create cultures `en` and `ar`.
- Add a String Table `ST_UI`; port keys from `web/src/i18n.js` (same key names).
- Set text flow direction per culture (`ar` = RightToLeft) in the String Table / widget bindings.
- Use a font with Arabic glyphs (for example Noto Kufi Arabic) with ligatures enabled.

## 4. Backend URL

- `UHABIBAIClient::BackendBaseUrl` defaults to `http://127.0.0.1:8787` for editor testing.
- For Android on a device use your machine's LAN IP or an HTTPS server. Android blocks cleartext HTTP by default;
  use HTTPS in production. **Never put an AI provider key in the Unreal project or packaged game.**

## 5. Packaging notes

- **Desktop**: Platforms → Windows/Mac/Linux → Package Project. Use Shipping.
- **Android**: Install Android Studio + SDK/NDK, configure in Unreal, add your keystore, set package name.
  Test on physical devices and measure FPS per device (see graphics profiles). Provide ARM64 and ASTC textures.
- **iOS**: Requires macOS with Xcode. Sign with an Apple Developer account. Test on a device.
- **WebGPU / WASM**: Enable the platform support in your engine build and package for Web. Treat this as
  **experimental**: WebGPU support varies by browser/GPU, Android and iOS browsers may not support the required
  features, and the package is separate from the Android build. The web MVP in `web/` is the verified browser
  build in this repository.

## 6. Verification checklist

After building in Unreal, add results to `Documentation/Testing/TEST_REPORT.md`:
editor compile, PIE: walk, interact with each of the 4 locations, complete a math assessment, serve an order,
chat with HABIB AI through the backend, save/continue, switch to Arabic (RTL), Android package on a device.
