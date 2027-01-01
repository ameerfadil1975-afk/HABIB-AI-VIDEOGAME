# Known Limitations and Future Roadmap

## Known limitations of the current MVP

### Environment limits
- No Unreal Engine, GPU, Android SDK, Xcode or Supabase project was available. The Unreal C++ project is
  **uncompiled source**, the Supabase schema **unexecuted**, and no Android, iOS or WebGPU package exists.
- The playable build is a Three.js/WebGL vertical slice, not an Unreal package.

### Web MVP gameplay limits
- Only 5 of the 7 planned locations are playable (Marketplace and Community Center are decorative shells).
- Academy labs are 3-question assessments; no separate lesson viewer, speaking/listening audio or coding sandbox yet.
- Café has one counter flow; no employees, furniture placement, multiple branches, or customer patience timer.
- Café menu has 4 products; expansion (level 2) gives satisfaction and a badge, not new products yet.
- NPCs are ambient characters with idle animation; only HABIB (at the AI center) has dialogue.
- Player can ask HABIB from the HUD anywhere; the in-world HABIB NPC at the AI center has no separate proximity chat.
- Missions and questions are fixed content; no daily missions, personalisation or AI-generated missions.
- No user accounts or cloud sync in the client; save is localStorage only (works offline).
- No login, no parental controls screen, no analytics dashboard yet. Safety filter is a pattern list + prompt.
- No voice input/output.
- No music tracks or recorded voice effects; only synthesized UI tones. Audio assets must be original or licensed.
- Web version is WebGL; the Unreal WebGPU/WASM target is experimental and untested.

### Unreal scaffold limits
- C++ classes were not compiled against an engine. Names, includes and API calls may need small fixes for your
  engine version. No `.uasset`/`.umap` content is included (must be authored in Unreal Editor per the guide).
- Blueprint assets (character BP, Anim BP, UMG widgets, input assets, DataTable) must be created in the editor.
- Android/iOS/WebGPU packaging steps are documented but unverified.

## Roadmap

### Next (finish the MVP in Unreal)
1. Build the Unreal project in the editor, compile, and pass the checklist in the Unreal guide.
2. Port the verified web state logic to Blueprint/C++ systems and the Supabase sync client.
3. Android device testing and graphics profile tuning; fix performance problems found on devices.
4. Add real character animations (idle, walk, run, jump, wave, talk, think, cheer, learn, work, reactions) and audio.

### Expansion 1 — HABIB City
Larger town, more businesses, more NPCs with daily schedules, marketplace and community center interiors.

### Expansion 2 — HABIB Entrepreneurship
Virtual startups, product development, marketing, customer management, business challenges.

### Expansion 3 — Multiplayer
Shared educational activities, cooperative challenges, community events, safe moderated social features.

### Expansion 4 — Advanced AI
Voice conversations, personalised learning paths, AI-generated missions, intelligent NPC dialogue.
Requires moderation, privacy review and parental consent flows before release to children.

### Expansion 5 — Global HABIB World
More languages, international learning content, more cities and businesses, global community.

## Commercial model (future, not in MVP)

Optional premium educational content, school/institution licensing, family subscriptions, sponsored educational
activities, optional cosmetics, education partnerships. No intrusive ads, no pay-to-win, children's privacy first.
Validate engagement and learning outcomes before adding any monetisation.
