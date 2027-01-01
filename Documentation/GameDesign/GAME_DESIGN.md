# Game Design Document — HABIB World MVP

## 1. Vision

A colourful, welcoming 3D town where learning, creativity, business and community connect.
Core loop: **LEARN → PRACTICE → CREATE → EARN → GROW → HELP OTHERS**.

## 2. Official HABIB character

Authoritative look (fixed in `web/src/game/habib.js`, must match the reference sheet):

- Friendly stylized boy, dark eyes, black traditional cap.
- Royal-blue traditional top with gold collar and placket.
- Purple trousers with a repeating diamond pattern.
- Same face, head-to-body ratio and proportions in every world, promotion, cutscene and dialogue.
- Reusable rig: one builder for the player, HABIB NPC and recoloured NPCs.

Animations required for the Unreal skeletal mesh (procedural in the web MVP):
idle, walk, run, jump, greeting (wave), talking, thinking, celebrating (cheer), learning (sit/listen),
working (café prep), emotional reactions (happy, surprised, sad).

## 3. Town — HABIB World

| Location | Position (x, z) | Role in MVP |
| --- | --- | --- |
| Town Square + fountain | (0, 0) | Spawn area, navigation hub, NPCs |
| HABIB Academy | (0, -34) | 4 labs: math, English, computer, creative design |
| HABIB Coffee & Kitchen | (30, 4) | Café business gameplay |
| HABIB AI Center | (-30, 4) | HABIB AI mentor (chat) |
| Player Home | (0, 38) | Profile, manual save |
| Marketplace, Community Center | (28, -22), (-28, -22) | Decorative shells for future expansion |

Buildings, trees, lamps and signs are modular pieces so new locations reuse the same kit.

## 4. Controls and HUD

- Desktop: WASD/arrows move, Shift run, Space jump, E/Enter interact, Esc close panel, drag mouse to turn camera.
- Touch: left virtual joystick, right round buttons (jump, interact), HABIB button, settings button, drag background to turn camera.
- HUD: level, XP bar, virtual coins, current mission, minimap, interaction prompt, Ask HABIB, settings.
- Panels are modal and scrollable; layout uses RTL-safe logical properties.

## 5. Academy

Four labs. Each assessment has 3 questions and needs 2 correct to pass.

| Lab | Content | Reward on first pass |
| --- | --- | --- |
| Mathematics | Addition/subtraction, multiplication/division, fractions, decimals, percentages, algebra, practical café order math | +40 XP, +15 coins, +1 Math skill |
| English | Café greetings, ordering, vocabulary, business English, listening-style comprehension | +40 XP, +15 coins, +1 English skill |
| Computer & Software | Computer literacy, internet safety, coding concepts, debugging | +40 XP, +15 coins, +1 Tech skill |
| Creative Design | Branding, poster message/audience, contrast, product thinking, feedback | +40 XP, +15 coins, +1 Design skill |

No reward is given for opening the academy or a classroom. A failed attempt gives a retry with no reward.
Re-passing a lab allows practice with no extra reward.

## 6. Café

Menu, recipe order (ingredients must be tapped in sequence), default price:

| Product | Recipe steps | Default price |
| --- | --- | --- |
| Lahmajun | dough → meat → cheese | 8 |
| Coffee Bun | bun → coffee | 5 |
| Milk Tea | tea → milk → sugar | 4 |
| White Coffee | coffee → milk → sugar | 4 |

- Open / close café; closed café refuses orders.
- Wrong ingredient: satisfaction −2, order stays. Missing ingredient: restock first.
- Serve complete order: revenue = current price (+1 tip if satisfaction ≥ 92), sales += revenue, coins += revenue,
  satisfaction +1 (max 100), orders served +1, +6 XP, +1 Business skill. Every 5 served orders = new café day.
- Inventory: 8 ingredients; restock +5 for 5 virtual coins (counts as expense).
- Price can be set 1–20 per product. Expansion: level 2 for 60 coins (adds satisfaction, unlocks extra facilities in Unreal).
- Dashboard: sales, expenses, profit (sales − expenses), orders served, satisfaction, day.
- All currency is virtual and labelled so in the UI.

## 7. HABIB AI

- Interactive mentor chat with the 7-step problem-solving method: understand, find important facts, break into
  parts, list ideas, compare, act, review.
- Topics: math (safe single-operation arithmetic, percentages, fractions), English phrases, coding concepts,
  design basics, business advice using live café stats, general Socratic fallback.
- Safety: refusal for unsafe or private-data requests. No personal data requested. Short, age-appropriate replies.
- Marker "Offline tutor" appears when the local tutor answered.

## 8. Economy (virtual only)

- Start: 30 coins. Earn from missions, assessments, café sales.
- Spend on restock, café expansion; future: furniture, clothes, decorations, learning materials, world upgrades.
- No real-money purchases, ads or pay-to-win in the MVP.

## 9. Missions and achievements

| Mission | Condition | Reward |
| --- | --- | --- |
| Explore HABIB World | Walk 20 m (real movement only) | 10 XP, 5 coins |
| Coffee Order Math | Pass Mathematics Lab | 40 XP, 15 coins |
| Speak to a Customer | Pass English Class | 40 XP, 15 coins |
| First Code Steps | Pass Computer Lab | 40 XP, 15 coins |
| Design a Brand | Pass Creative Design Studio | 40 XP, 15 coins |
| Open the Café | Café open and 3 orders served | 50 XP, 20 coins |
| Ask HABIB | Send at least 1 AI message | 30 XP, 10 coins |
| HABIB Master | All 4 labs passed and 5 orders served | 120 XP, 50 coins |

Achievements (9): First Step, Math Earner, English Speaker, Tech Explorer, Young Designer, Barista (5 orders),
Saver (100 coins held), Curious Mind (3 chats), Academy Scholar (all 4 labs).

## 10. Save and progression

Autosave on every reward and action; manual save from Home; position saved when leaving the page.
Continue restores profile, position, missions, labs, café state, inventory, coins and language.
Works offline (localStorage); Supabase sync is designed but not enabled yet.

## 11. Localization

English (LTR) and Arabic (RTL). `dir` and `lang` switch on the document root. All UI text, mission titles and
descriptions, achievements, café items, questions, hints and tutor replies are bilingual. Layout uses logical
insets and a Cairo/Tahoma-friendly font stack for Arabic shaping.

## 12. Art and audio direction

Stylized low-poly town, bright balanced palette (grass green, cream, royal blue, purple, gold), hemisphere +
directional light, no real-time shadows in the web MVP for mobile performance. Synthesized UI sounds for click,
correct, wrong, reward, coin, jump; background music is not included yet (no licensed audio assets).

## 13. Graphics profiles

Low: 0.8× pixel ratio capped at 1. Medium: capped at 1.5. High: capped at 2. Quality can be changed in Settings
in-game; the web MVP has no shadow maps or post-processing to keep mobile frame rate stable.
