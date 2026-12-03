# Merry Rustmas — Design Spec

**Date:** 2026-12-04  
**Source Spec:** `AGENTS.md`

## Intent
Build a studio-grade 1920×1080 @ 90fps Remotion 3D lyric video (`MerryRustmas`) set inside an original Zed-inspired code editor where a Rust crate (`merry_rustmas`) is scaffolded, written, compiled, and executed while one user-selected section of Bleachers — *"Merry Christmas, Please Don't Call"* is displayed word-by-word in sync with the audio.

## Constraints
- Resolution `1920×1080`, `FPS = 90` in `src/timing.ts` (must remain valid if changed to `60`), all timing in seconds via `sec(s) = Math.round(s * FPS)`.
- Strict TypeScript (`npx tsc --noEmit` zero errors).
- No CSS transitions/animations, Tailwind animation classes, `setTimeout`, `requestAnimationFrame`, or `Math.random()`. All motion driven by `useCurrentFrame()`, `interpolate()`, `spring(fps)`, `random(seed)`.
- Audio & lyrics: source `.mp3` copied untouched to `public/audio/full.mp3`; section cut strictly from user-provided `lyrics/lyrics.txt` (verbatim, never guessed or transcribed independently).
- No Zed logo, wordmark, or official assets; generic icons via `lucide-react`.
- Rust toolchain (`cargo`) is not installed on this machine; therefore `src/code/snippets.ts` defines a valid, consistent Rust 2021 crate (`rand`, `crossterm`), outro build output matches `Cargo.toml`, and the terminal ASCII Christmas tree is computed deterministically in TypeScript from the exact tree logic.
- Unavailable external skills (`motion-design`, `kinetic-typography`, `motion-design-skills`) are noted; build proceeds with `remotion-best-practices`, `remotion-markup`, `remotion-captions`, `remotion-docs`, and `frontend-design`.

## Approaches Considered

1. **CSS 3D DOM Stage (`perspective: 2000px`, `preserve-3d`) + Catmull-Rom Camera + Shiki DOM Tokens (Selected)**
   - Keeps `JetBrains Mono` (30px) and `Space Grotesk` display type razor-sharp at 1920×1080 across camera rotations up to ±25°.
   - Fast deterministic frame rendering at 90fps; supports depth layers (`translateZ`), dynamic DoF `blur()`, and `TransitionSeries` scene boundaries.
   - Trade-off: snow/particles and tree FX use DOM/SVG/Canvas overlays rather than WebGL meshes.
2. **Full `@remotion/three` WebGL Scene**
   - True 3D lighting/geometry, but rendering crisp syntax-highlighted code editor UI and word-level typography inside WebGL textures/DOM-over-Three adds complexity, aliasing risk, and slow headless render times.
3. **2D Camera Pan/Zoom Only**
   - Fails `AGENTS.md` §5 requirement for multi-directional 3D yaw/pitch/roll/dolly choreography.

## Architecture Overview
- **Pipeline (`scripts/`):** `align-lyrics.ts` transcribes `public/audio/full.mp3` via `@remotion/install-whisper-cpp` (`large-v3-turbo` / `large-v3`) and fuzzy-aligns `lyrics/lyrics.txt` into `src/data/lyrics-timing.json` (+ `lyrics-overrides.json`). `cut-audio.ts` slices `public/audio/clip.mp3` with `LEAD_IN`/`TAIL` and `afade` via FFmpeg and writes `src/data/clip.json`.
- **Core Timing & Theme:** `src/timing.ts`, `src/theme.ts` (One-Dark palette + Rust/Christmas accents, `JetBrains Mono` + `Space Grotesk`), `src/audio/useBass.ts` (`useAudioData` + `visualizeAudio` smoothed low-frequency energy).
- **Editor UI (`src/editor/` & `src/code/`):** Shiki `codeToTokens` Rust syntax highlighter; Zed-inspired `Window`, `ProjectPanel`, `Tabs`, `CodeView` (line numbers, git gutter, indent guides, autocomplete, multi-cursor, diagnostic), collapsible `Terminal`, and live `StatusBar`.
- **3D Camera & FX (`src/camera/` & `src/fx/`):** Continuous-velocity Catmull-Rom spline (`spline.ts`) evaluating alternating keyframes (`path.ts`) with anticipation, ≤12° legibility constraint during lyrics, micro-drift, bass pulse, and depth-layered `Snow`, `Particles`, `Grain`, and `Vignette`.
- **Compositions (`src/Root.tsx`, `src/scenes/`, `src/lyrics/`):** `LyricsDebug` for ±1-frame sync verification; `MerryRustmas` orchestrating `Intro` → `Lyrics` (6 non-repeating treatments ending in `Hero`) → `Outro` → `Credits` via `TransitionSeries` with `calculateMetadata`.
