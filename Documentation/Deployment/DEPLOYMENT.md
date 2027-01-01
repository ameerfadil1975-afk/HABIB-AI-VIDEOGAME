# Build and Deployment Instructions

## 1. Web vertical slice (verified path)

Requirements: Node.js 20+.

```bash
# Backend
cd server
npm install            # no dependencies; creates nothing extra
npm test               # 7 tests
PORT=8787 npm start

# Frontend (second terminal)
cd web
npm install
npm run dev            # http://localhost:3004, proxies /api -> 127.0.0.1:8787
```

### Single-server production mode

The backend serves `web/dist` when it exists, so one process can host the game and the API:

```bash
cd web && npm run build
cd ../server && PORT=8080 npm start     # serves http://0.0.0.0:8080/ and /api/*
```

Put it behind HTTPS (reverse proxy or platform) before public use.

### Backend environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8787` | Listen port |
| `AI_API_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible base URL |
| `AI_API_KEY` | empty | Provider key. Empty = built-in local tutor |
| `AI_MODEL` | `gpt-4o-mini` | Model name |
| `AI_RATE_LIMIT` | `20` | Requests per IP per 10 minutes |

Never commit `.env` and never copy keys into `web/` or the Unreal project.

### Health checks

- `GET /api/health` → `{ ok, provider, requests }`
- `GET /api/stats` → request counters (no personal data)

## 2. Supabase backend (prepared, not deployed)

Follow [`supabase/README.md`](../../supabase/README.md): run `schema.sql`, enable auth providers, keep
`service_role` server-side. After that, add the sync client to `web/src/game/` (not implemented in the MVP).

## 3. Android native (requires Unreal Engine on your machine)

1. Open `unreal/HABIB_AI/HABIB_AI.uproject` in Unreal Engine 5.x (set `EngineAssociation` to your version).
2. Build the content described in `Documentation/Development/UNREAL_PROJECT_GUIDE.md` (map, character, Blueprints, widgets).
3. Set `UHABIBAIClient::BackendBaseUrl` to your HTTPS backend.
4. Install Android Studio, SDK, NDK, and configure Android SDK in Unreal Editor.
5. Set the package name, version, and signing keystore.
6. Platforms → Android → Package Project (ASTC textures, ARM64). Install the APK/AAB on physical devices.
7. Measure FPS on at least one low-end and one mid-range device; set Low/Medium/High profiles from the results.

## 4. iOS native (requires macOS + Xcode)

Same as above on a Mac with Xcode and an Apple Developer account; package iOS, sign, test on device via TestFlight.

## 5. Experimental WebGPU / browser build (Unreal)

1. This requires an engine build with the WebGPU/WASM platform enabled. Not available in this environment.
2. Keep it as a separate platform target; do not reduce the Android build for it.
3. Add a WebGPU capability check before loading, a loading screen, reduced textures and simpler environment
   for the browser build, and a clear "device not supported" message.
4. WebGPU support differs by browser and GPU, especially on mobile browsers. Report results per browser/device.

## 6. CI

`.github/workflows/ci.yml` runs backend tests and the web production build on every push and pull request.
Add Unreal build steps only on a runner with the engine installed (self-hosted).
