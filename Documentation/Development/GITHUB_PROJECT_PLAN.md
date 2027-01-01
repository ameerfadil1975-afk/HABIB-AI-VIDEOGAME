# GitHub Project Plan

Repository name: `HABIB-AI-VIDEOGAME`

The repository files (README, LICENSE, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, AGENTS, .gitignore, CI,
issue templates, Documentation/) are in place. The GitHub repository itself, its issues and milestones
still need to be created on GitHub and pushed (needs the user's approval / credentials).

## Milestones

| Milestone | Scope | Status |
| --- | --- | --- |
| M1 — Playable foundation | HABIB character, town, movement, camera, interaction, main menu, saving | Done in web slice; Unreal pending |
| M2 — Academy | Labs, assessments, XP and rewards | Done in web slice; Unreal pending |
| M3 — Café | Products, orders, prep, inventory, payments, dashboard | Done in web slice; Unreal pending |
| M4 — HABIB AI | Mentor chat, problem-solving flow, secure backend | Done in web slice; Unreal pending |
| M5 — Connected MVP | Missions, economy, achievements, Arabic/English, release docs | Done in web slice; Android pending |
| M6 — Unreal port | Compile UE project, assets, Blueprints, UMG, animations | Not started (no engine here) |
| M7 — Mobile release | Android package + device testing, iOS configuration | Not started (no toolchain here) |
| M8 — Browser experiment | Unreal WebGPU build + compatibility report | Not started (experimental) |

## Issues to create (ready to paste)

### Core game development
1. Port web state modules (economy, missions, café, academy) to Unreal subsystems and Blueprints.
2. Add interaction markers and prompts for all 7 locations.
3. Add player inventory UI and furniture/decor purchases.

### Character and animation
4. Import official HABIB skeletal mesh, materials, LODs and mobile textures.
5. Create Anim Blueprint with 11 required animations and blend spaces.
6. Add NPC variants using the same character asset.

### Academy
7. Build Academy map interior with 4 lab stations and UMG lesson/quiz widgets.
8. Add listening/speaking practice and a coding sandbox mini-lab.
9. Load question banks from String Tables/Data Tables for both languages.

### Coffee & Kitchen
10. Build café interior, counter, prep stations and delivery pickup.
11. Implement café employees, customer patience and expansion menu items.
12. Add second café branch unlock.

### HABIB AI
13. Connect `UHABIBAIClient` to the backend and build the chat UMG widget.
14. Add AI conversation persistence in Supabase (`ai_conversations`).
15. Add provider moderation API and parental controls screen.

### Backend / Supabase
16. Run `supabase/schema.sql` and test RLS policies with two users.
17. Deploy `sync-progress` Edge Function and add client sync (offline-first merge).
18. Add authentication flow to the client (email or anonymous guest).

### UI/UX and localization
19. Build UMG widget set with RTL layout tests for Arabic.
20. Add audio settings and accessibility options (text size, contrast).

### Mobile optimization
21. Package Android build; measure FPS on low-end and mid-range devices.
22. Configure ASTC textures, LODs, instancing, memory and draw-call budgets.

### WebGPU
23. Configure the Unreal Web/WASM build, capability check, loading screen and unsupported-device message.

### Testing
24. Add automated Unreal functional tests for movement, interaction, assessment, café and AI client.
25. Add browser end-to-end test suite to CI (Playwright) for the web slice.

### Deployment
26. Set up CI runner with Unreal Engine; add BuildCookRun for Android.
27. Prepare iOS signing and TestFlight configuration.
28. Publish deployment and privacy documentation.
