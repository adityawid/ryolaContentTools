# Spectrum Studio

Desktop application for creating YouTube music visualizer videos from audio files.

Built with Electron + React + TypeScript + Vite + TailwindCSS.

## Features

- Audio playback with transport controls (play/pause/stop/seek/volume)
- 5-band equalizer with 6 presets (Flat, Bass Boost, Acoustic, Electronic, Rock, Pop)
- 4 visualizer modes (Bars, Circle, Wave, Particles) with customizable colors
- 4 templates (Monstercat, NCS, Podcast, Minimal)
- Album cover and metadata overlay
- Export to MP4 video (720p / 1080p)
- Save/load project files (`.spectrum`)
- **Multi-Channel YouTube Dashboard** — login with Google to connect channels, add multiple channels from one account, monitor views, watch time, subscribers, and earnings across all channels in one place. Per-channel disconnect with persistent token storage

## Requirements

- Node.js >= 20
- pnpm (auto-installed if missing)
- Google Cloud Project with YouTube Data API v3 & YouTube Analytics API enabled (for Dashboard feature)

## Quick Start

### Setup Google OAuth (Dashboard)

1. Create a project at [Google Cloud Console](https://console.cloud.google.com)
2. Enable **YouTube Data API v3** and **YouTube Analytics API**
3. Create OAuth 2.0 credentials (Desktop application type)
4. Copy `.env.example` to `.env` and fill in your credentials:

```
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

### Run Development Server

```bash
# Linux / macOS
./run.sh

# Windows (Git Bash or WSL)
./run.sh

# Or manually
pnpm install
pnpm dev
```

The app opens at `http://localhost:5173` with hot reload.

### Build for Your Platform

```bash
# Auto-detect current platform
./build.sh

# Or specify platform
./build.sh linux
./build.sh mac
./build.sh win
```

Output is in `apps/desktop/release/`.

### Build Using pnpm Directly

```bash
pnpm install
pnpm build:linux   # AppImage
pnpm build:mac     # DMG
pnpm build:win     # NSIS installer
```

## Platform Guide

### Linux

**Build output:** `apps/desktop/release/Spectrum Studio-1.0.0.AppImage`

**Run the AppImage:**
```bash
chmod +x "Spectrum Studio-1.0.0.AppImage"
./Spectrum\ Studio-1.0.0.AppImage
```

**Install system-wide (optional):**
```bash
# AppImage runs anywhere without installation
# To integrate with desktop:
sudo apt install appimage-install  # Debian/Ubuntu
# or just right-click → "Integrate into system" in file manager
```

**Troubleshooting:**
- GPU errors on headless systems are expected — app runs fine on actual desktop
- If audio doesn't work, ensure PulseAudio or PipeWire is running

### macOS

**Build requires:** macOS (cannot cross-compile from Linux/Windows)

**Build output:** `apps/desktop/release/Spectrum Studio-1.0.0.dmg`

**Run the DMG:**
1. Open the `.dmg` file
2. Drag `Spectrum Studio` to `Applications`
3. Launch from Applications or Spotlight

**First launch (Gatekeeper):**
- Right-click the app → Open → Open (bypasses unsigned app warning)
- Or: `xattr -cr /Applications/Spectrum\ Studio.app`

**Code signing (optional):**
- Requires Apple Developer account
- Set `CSC_LINK` and `CSC_KEY_PASSWORD` environment variables before build

### Windows

**Build output:** `apps/desktop/release/Spectrum Studio Setup 1.0.0.exe`

**Run the Installer:**
1. Double-click the `.exe` file
2. Choose installation directory
3. Desktop and Start Menu shortcuts are created automatically

**First launch (SmartScreen):**
- Click "More info" → "Run anyway" (unsigned app warning)
- Or right-click → Properties → Unblock → Apply

**Notes:**
- Windows builds must be created on Windows (or via CI)
- NSIS installer supports custom install directory

## Project Structure

```
rylyoutubetools/
├── apps/desktop/          # Electron + React app
│   ├── src/
│   │   ├── main/          # Electron main process
│   │   ├── preload/       # Context bridge (IPC)
│   │   └── renderer/      # React UI
│   ├── build/             # App icons (icon.png/icns/ico)
│   └── release/           # Build output
├── packages/
│   ├── shared/            # Types, constants, schemas
│   ├── audio-engine/      # Web Audio API, EQ, FFT
│   ├── visualizer-engine/ # Canvas2D renderers
│   ├── composition-engine/# Layer compositor
│   ├── template-engine/   # Visual templates
│   ├── export-engine/     # Video export pipeline
│   └── youtube-engine/    # YouTube OAuth, Data API, Analytics API
├── run.sh                 # Dev startup script
├── build.sh               # Production build script
└── package.json           # Root workspace config
```

## Development Commands

| Command | Description |
|---------|-------------|
| `./run.sh` | Install deps + start dev server |
| `pnpm dev` | Start dev server (hot reload) |
| `pnpm build` | Build for current platform |
| `pnpm build:linux` | Build AppImage |
| `pnpm build:mac` | Build DMG |
| `pnpm build:win` | Build NSIS installer |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Type-check all packages |
| `pnpm test` | Run all tests |
| `pnpm clean` | Clean all build artifacts |

## Tech Stack

- **Electron** 31 — Desktop runtime
- **React** 18 — UI framework
- **TypeScript** 5.5 — Type safety
- **Vite** 5 — Build tool
- **TailwindCSS** 3 — Styling
- **Zustand** 4 — State management
- **Zod** 3 — Schema validation
- **Recharts** 2 — Charts (dashboard)
- **date-fns** 3 — Date utilities
- **electron-store** 10 — Secure local storage
- **dotenv** 16 — Environment config

## License

MIT
