# Environment Inspection Report

Date: 2026-12-31. Performed before implementation (Phase 1).

## What this environment provides

| Item | Result |
| --- | --- |
| OS / kernel | Linux (gVisor sandbox), x86_64 |
| CPU / RAM / disk | 4 cores, 8 GB RAM, 19 GB free in `/workspace` |
| GPU | None (`/dev/dri` does not exist) — software WebGL only |
| Node.js / npm | v24.22.1 / npm 11.x (network access to npm registry works) |
| Python 3, git, curl | Available |
| Browser testing | Freebuff cloud browser (Chromium) with Playwright-style control |
| Preview hosting | Chat dev-server proxy (port 3004) |

## Unreal Engine plugin and toolchain

| Requested capability | Found | Notes |
| --- | --- | --- |
| Unreal Engine plugin in Freebuff | **Not available** | No Unreal tool, MCP server or editor bridge is connected to this chat |
| Unreal Engine 5.x installation | **Not installed** | No `UnrealEditor`, `UnrealBuildTool`, `/opt` Unreal folder or engine source anywhere in the VM |
| Unreal C++ compilation | **Not possible** | Needs the engine headers and UBT; Linux build also needs clang + the UE Linux cross toolchain |
| Asset import / project editing / packaging | **Not possible** | Requires Unreal Editor (no display, no engine) |
| Android native packaging | **Not possible** | No Android SDK/NDK, no UE Android target |
| iOS native packaging | **Not possible** | Requires macOS + Xcode; this is Linux |
| WebGPU / WASM export | **Not possible** | Requires the UE WebGPU/WASM target; no engine installed |
| Supabase live project | **Not available** | No credentials in the environment |

## Decision

The game could not be built, opened or packaged in Unreal Engine in this environment. Per the request
("If an integration is unavailable, identify the limitation and provide an alternative implementation
workflow"), the work was split into:

1. **A real, playable vertical slice delivered now** — a 3D Three.js game with the official HABIB
   character, the town, academy assessments, café gameplay, the AI mentor, economy, missions,
   achievements, saving and English/Arabic RTL UI, plus a secure Node AI backend and tests.
2. **Unreal Engine 5 source scaffold** — configs, C++ gameplay classes (game instance/save, economy,
   missions, character, interaction component, interactable interface, AI HTTP client) and a detailed
   Blueprint/asset integration guide. This code is **not compiled** and must be built in Unreal Editor
   on a machine with the engine (see `Documentation/Development/UNREAL_PROJECT_GUIDE.md`).
3. **Supabase schema, RLS policies and reward RPC**, ready to run in the SQL editor.

Nothing in this repository claims an Unreal build, an Android package, an iOS package or a WebGPU build
exists. Those remain Phase 7–8 work on real toolchains.
