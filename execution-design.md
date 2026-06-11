# Spectrum Studio Technical Design Document

## Technology Stack

Frontend:

* React
* TypeScript
* Vite
* TailwindCSS
* Zustand
* Zod

Desktop:

* Electron
* electron-builder

Export:

* ffmpeg-static

Testing:

* Vitest
* Playwright

---

# Architecture

Electron Main Process

Responsibilities:

* Native filesystem access
* Export orchestration
* FFmpeg execution
* Application lifecycle

Electron Preload

Responsibilities:

* Secure IPC bridge

Renderer Process

Responsibilities:

* UI
* Preview
* Audio playback
* Visualizer rendering

---

# Internal Modules

## Audio Engine

Responsibilities:

* Decode audio
* Playback
* Equalizer
* FFT analysis

Technology:

* Web Audio API
* OfflineAudioContext

---

## Visualizer Engine

Responsibilities:

* Draw frames
* Preview rendering

Technology:

* Canvas2D

Future Upgrade:

* PixiJS

---

## Composition Engine

Layer Order:

Background

↓

Album Cover

↓

Spectrum

↓

Metadata

↓

Effects

---

## Template Engine

Responsibilities:

* Apply layouts
* Restore presets

Built-in Templates:

* Monstercat
* NCS
* Podcast
* Minimal

---

## Export Engine

Responsibilities:

* Offline frame rendering
* Frame sequencing
* FFmpeg encoding

---

# Export Pipeline

Preview Pipeline

Audio

↓

FFT

↓

Canvas

↓

Realtime Preview

Export Pipeline

Audio

↓

Offline FFT

↓

Frame Renderer

↓

PNG Frames

↓

FFmpeg

↓

MP4

---

# FFmpeg Command

ffmpeg 
-r 30 
-i frame_%06d.png 
-i input_audio.wav 
-c:v libx264 
-pix_fmt yuv420p 
-preset fast 
-c:a aac 
-b:a 192k 
-s 1280x720 
output.mp4

---

# Folder Structure

spectrum-studio/

apps/
desktop/

packages/
audio-engine/
visualizer-engine/
composition-engine/
template-engine/
export-engine/
shared/

assets/
templates/
themes/
presets/

tests/
docs/
