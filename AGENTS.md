# AGENTS.md — "Merry Rustmas" lyric video (Remotion)

You are a senior motion designer and Remotion engineer. Build a cinematic **3D lyric video** set inside a **Zed-style code editor**, where a Rust project is created, written and finally built, while the lyrics of one section of the song appear perfectly synced to the music. The result should look like studio-made motion graphics, not a template.

Work autonomously, scene by scene, and verify your own output (section 11). Ask the user only when something in this file says to.

---

## 0. Skills to load first (mandatory)

Before writing any code, load and read these skills with your skill tool. Apply their rules throughout; when they conflict with this file, this file wins.

| Skill | Use it for | Install if missing |
|---|---|---|
| `remotion-best-practices` (+ `remotion-markup`, `remotion-captions`, `remotion-docs`) | Remotion rules, captions, current API | `npx remotion skills add` |
| `motion-design` (LottieFiles) | Easing/duration tables, motion personality, choreography checklist | `npx skills add LottieFiles/motion-design-skill` |
| `kinetic-typography` skills (iart-ai) | Word-by-word lyric animation, beat-synced type | `npx skills add iart-ai/kinetic-typography-skills` |
| `motion-design-skills` (iart-ai) | Beat-synced cuts, camera choreography | `npx skills add iart-ai/motion-design-skills` |
| `frontend-design` (Anthropic) | Typography, color, layout taste for the editor UI | `npx skills add https://github.com/anthropics/skills --skill frontend-design` |

If a skill is not installed, **do not install it yourself**. List what is missing, tell the user the install command above, and continue with the skills that are available. Never silently skip this step. Always check `remotion-docs` before using an API you are not 100% sure about.

---

## 1. Technical spec

| Item | Value |
|---|---|
| Main composition ID | `MerryRustmas` |
| Debug composition ID | `LyricsDebug` (see section 6.4) |
| Resolution | 1920 × 1080 |
| FPS | **90**, defined once as `FPS` in `src/timing.ts` (must still work if changed to 60) |
| Duration | `INTRO + audio clip length + OUTRO`, computed in `calculateMetadata` |
| Output | MP4, H.264, CRF 16 |
| Language | TypeScript strict, zero `tsc` errors |

All timing is written in **seconds** and converted with `sec(s) = Math.round(s * FPS)`. Never hard-code frame numbers.

---

## 2. Audio: cut one section of the song

The user has placed an `.mp3` of the song (Bleachers — "Merry Christmas, Please Don't Call") in this project. Only **one section** of it is used: the section whose lyrics are in `lyrics/lyrics.txt`.

1. Find the mp3. Copy it to `public/audio/full.mp3`. Never modify or delete the original.
2. Read `lyrics/lyrics.txt` (one lyric line per text line, written by the user).
   - **If the file is missing or empty, stop and ask the user to create it.** Do not transcribe, guess, or write lyrics yourself.
   - Use the text **verbatim**. Never correct, paraphrase, translate, or reorder it.
3. Find where that section starts and ends in the song (section 6.1 alignment).
4. Cut the clip:
   - `start` = start of the first line − `LEAD_IN` (default 1.5 s). If that pulls in vocals from a previous line of the song, reduce the lead-in to the last silent/instrumental point.
   - `end` = end of the last line + `TAIL` (default 4 s), cut at a low-energy point so it does not end mid-note.
   - Use Remotion's bundled ffmpeg (`npx remotion ffmpeg ...`), or system `ffmpeg` if available, with a short `afade` in (0.4 s) and out (1.5 s). Output `public/audio/clip.mp3`.
   - Save the chosen `start`/`end` (seconds in the full song) to `src/data/clip.json`.
5. In the composition, the clip plays inside a `<Sequence>` that starts at the end of the intro, minus `LEAD_IN`, so the first sung word lands exactly at the start of the lyric section. The intro may be silent before that; a silent pre-roll is fine and feels cinematic.

---

## 3. Structure and timeline

| Part | Length | Content |
|---|---|---|
| **Intro** | ~9 s (`INTRO`) | Project creation in the editor. No lyrics yet. |
| **Lyrics** | = clip length | Every line of `lyrics.txt` appears, synced to the frame. Code keeps evolving underneath. |
| **Outro** | ~8 s (`OUTRO`) | `cargo build --release`, then run, then final wide shot and fade to black. Overlaps the clip's tail. |

### 3.1 Intro: building the project (silent pre-roll)
Inside the editor's integrated terminal and project panel:
1. Empty window, blinking cursor in the terminal. Type `cargo new merry_rustmas` → output appears.
2. Type `mkdir -p src/scene src/lyrics src/fx`. Folders spring into the project panel one by one (staggered, with a subtle bounce).
3. Create files with the "new file" interaction (panel item appears, then a tab opens): `src/scene/mod.rs`, `src/scene/tree.rs`, `src/scene/snow.rs`, `src/lyrics/mod.rs`, `src/lyrics/timeline.rs`, `src/fx/glow.rs`.
4. Quick-cut typing of short module skeletons in 3–4 of those files (switching tabs), then `src/main.rs` with the `mod` declarations. Fast, rhythmic, satisfying.
5. The camera makes its first big 3D move as the music fades in and lands on `main.rs` exactly when the first lyric starts.

### 3.2 Outro: the build
1. Terminal: `cargo build --release`. A list of `Compiling <crate> vX.Y.Z` lines streams in with a progress bar, then a green `Finished release [optimized] target(s) in …`.
2. `./target/release/merry_rustmas` runs: an ASCII Christmas tree is printed line by line, ornaments light up with the bass of the song's tail, and snow falls through the terminal.
3. Final camera pull-back into a wide 3D shot of the whole editor floating in space, then fade to black with the audio fade-out.
4. Credits (2 s, after or during the fade): `Music: Bleachers — "Merry Christmas, Please Don't Call"` and `Made with Rust 🦀 + Remotion`.

---

## 4. The editor (Zed-inspired)

Build an original editor UI **inspired by Zed's minimal look**. Do **not** use Zed's logo, wordmark, app icon, or any official asset. Use generic icons (e.g. Lucide).

- Window: rounded corners (12px), thin border, soft large drop shadow, three window dots, a slim title bar showing `merry_rustmas` and a branch label `main`.
- Left **project panel**: folder tree with chevrons, indent guides, file icons by type, active file highlighted.
- **Tabs** row with the active tab underlined in the accent color; a small modified-dot on unsaved tabs.
- **Editor**: line numbers (dim), current line highlight, indent guides, git gutter markers (green bar for added lines), inline diagnostics, an autocomplete popup appearing 1–2 times while typing, and one short multi-cursor edit moment.
- Bottom **terminal panel** that can expand/collapse with a spring.
- **Status bar**: `Rust`, `UTF-8`, `Ln x, Col y` (updating live while typing), a small "rust-analyzer ✓" indicator.

### Palette (`src/theme.ts`, One-Dark-style)
- Background `#1E2127`, editor `#282C34`, panels `#21252B`, border `#181A1F`, current line `#2C313C`
- Text `#ABB2BF`, dim `#5C6370`
- Keyword `#C678DD`, function `#61AFEF`, string `#98C379`, type `#E5C07B`, number `#D19A66`, error `#E06C75`, accent `#56B6C2`
- Rust accent `#F74C00`, Christmas gold `#FFD173`

### Type
- Code: **JetBrains Mono** (via `@remotion/google-fonts`), 30px, line height 1.55.
- Lyric display type: a characterful grotesk such as **Space Grotesk** or **Inter Tight** (weight 700–800). Choose with the `frontend-design` skill; justify the choice in a code comment.
- Syntax highlighting must be accurate: use `shiki` (`codeToTokens`, language `rust`) in `calculateMetadata` or a prebuild script, recolored with the palette. No hand-written regex highlighting.

---

## 5. 3D camera (multi-directional, smooth)

The whole video lives in a 3D stage. The camera moves **in many directions**, never just one.

### 5.1 Implementation
- CSS 3D on DOM (keeps text crisp): a stage with `perspective: 2000px`, world container with `transform-style: preserve-3d`. Use `@remotion/three` only if a specific effect truly needs WebGL.
- Depth layers (translateZ): far background (dark gradient, faint grid, far snow) → editor window at `z = 0` → floating lyric type `z = +150…+600` → near snow/particles.
- Depth of field: far layers get a small `blur()` that changes with camera distance.
- The camera is a list of keyframes `{ t, rotX, rotY, rotZ, x, y, z }` in `src/camera/path.ts`. Interpolate with a **Catmull-Rom (or cubic Hermite) spline** so velocity is continuous across keyframes (no stop-start jerks), plus gentle ease-in/out on the whole path.
- Apply the inverse camera transform to the world container.

### 5.2 Choreography rules
- Alternate directions: yaw left ↔ yaw right, pitch up ↔ pitch down, dolly in ↔ dolly out, slow orbit, slight roll (max ±4°). **Never use the same direction twice in a row.**
- Limits: rotation max ±25°; while a lyric line is being read, the angle relative to that text's plane eases to ≤ 12° so it stays legible.
- Moves start ~0.3 s **before** a lyric line (anticipation) and settle with a tiny overshoot.
- Big moves happen on phrase boundaries and in instrumental gaps; during sung lines, the camera only drifts.
- Add a constant micro-drift (a few px, slow sine with different periods per axis) so the frame is never perfectly still.
- Bass energy (section 7) adds at most +1.5% scale pulse. Never shake except on purpose.

---

## 6. Lyric sync (frame-accurate)

### 6.1 Alignment
1. Transcribe the **full song** with whisper.cpp via `@remotion/install-whisper-cpp` (use a large model, e.g. `large-v3` / `large-v3-turbo`) with token-level timestamps.
   - Optional but recommended for singing: isolate vocals first with `demucs --two-stems=vocals` (only if Python + demucs are available; never required).
2. Align each line of `lyrics.txt` to the transcript with a normalized, fuzzy sequence alignment (lowercase, strip punctuation, tolerate misheard words). **Displayed text always comes from `lyrics.txt`, never from the transcript.** The transcript only provides timestamps.
3. Produce `src/data/lyrics-timing.json`:
   ```json
   { "lines": [ { "index": 0, "start": 0.00, "end": 0.00, "confidence": 0.0,
                  "words": [ { "text": "…", "start": 0.00, "end": 0.00 } ] } ] }
   ```
   Times are seconds **relative to the clip**. Words come from `lyrics.txt`; word times are interpolated where alignment is missing.
4. Support manual fixes in `src/data/lyrics-overrides.json` (per line `start`/`end` shifts). Overrides always win.
5. If any line has low confidence (< 0.6), finish the build anyway, then tell the user exactly which line indices need checking in `LyricsDebug`.

### 6.2 Display rules
- Convert to frames with `sec()` and the clip's offset in the composition. Check the first word of every line lands within ±1 frame of its timestamp.
- Each line appears ~0.15 s before its first word, and stays until the next line starts (minimum 1.2 s on screen).
- Word-by-word: upcoming words dim (or hidden), the current word bright with a soft glow, past words at normal brightness.
- Line breaks inside a long line are chosen for rhythm and readability, never mid-phrase.

### 6.3 Treatments (vary them, do not repeat the same one back to back)
Each lyric line gets one treatment, chosen to fit the feel of the line and the camera move:
- **Comment:** typed as a `// ...` comment in the active Rust file, words appearing in sync.
- **String literal:** `const LINE: &str = "...";` with the string filling in word by word.
- **Diagnostic:** shown as an inline `note:` / `warning:` popup (rustc style) attached to a line of code.
- **Terminal:** printed by `println!` output in the terminal panel.
- **Floating 3D type:** large kinetic type in front of the editor at positive Z, with per-word spring stagger, while the editor recedes and blurs slightly.
- **Hero:** the **final line** (the song title) uses the biggest, most memorable treatment: full-screen kinetic title, gold accents, particles from the camera's position, then it settles into the outro.
Between lines and during instrumental gaps, the Rust code keeps being written in the background (tab switches, small edits) so the editor feels alive.

### 6.4 `LyricsDebug` composition
A plain composition showing: waveform of the clip, current time, current line index + text, and colored word boxes on a timeline. It exists only to verify sync.

---

## 7. Animation rules (non-negotiable)

- All motion comes from `useCurrentFrame()` + `interpolate()` / `spring()`. **No** CSS transitions/animations, Tailwind animation classes, `setTimeout`, or `requestAnimationFrame`.
- Randomness only via `random(seed)` from `remotion`. Never `Math.random()`.
- `spring()` always gets `fps` from `useVideoConfig()`.
- Default easing: `Easing.bezier(0.16, 1, 0.3, 1)`. Linear only for cursor movement during typing.
- Nothing pops in or out without easing. Use anticipation and small overshoot.
- Audio-reactive values: use `useAudioData` + `visualizeAudio` on the clip, take low-frequency bins, smooth over several frames. Drives cursor glow, tree ornaments, and the subtle scale pulse.
- Typing speed is varied deterministically (slightly longer pauses after `{`, `;`, and newlines).

---

## 8. Transitions

Use `TransitionSeries` from `@remotion/transitions` with `springTiming({ config: { damping: 200 } })` where scenes truly change (intro → lyrics, lyrics → outro, outro → credits). Inside the lyric section, prefer **camera moves and in-scene transitions** (panel expand, tab switch, depth pull) instead of cuts, so everything feels like one continuous 3D shot. Use `@remotion/motion-blur` on fast camera moves only if render time stays reasonable.

---

## 9. The Rust project shown on screen

- All Rust code shown must be **valid and consistent across files**: one real crate that would compile with `cargo build` (edition 2021).
- `Cargo.toml` may use `rand` and `crossterm`; the code must actually use them.
- If the Rust toolchain is available, create this crate for real in `rust-demo/`, run `cargo build --release`, and use the real `Compiling …` lines in the outro. If not, write plausible output matching `Cargo.toml`.
- The ASCII tree printed in the outro must be exactly what the shown `tree` function would print (recompute it in TypeScript).
- Lyric text that appears in comments or strings is only visual; it is not part of `rust-demo/`.

---

## 10. Project structure

```
lyrics/lyrics.txt              # user-provided, never edited by you
public/audio/full.mp3  clip.mp3
src/
  Root.tsx                     # MerryRustmas + LyricsDebug, calculateMetadata
  MerryRustmas.tsx
  timing.ts                    # FPS, sec(), INTRO, OUTRO, LEAD_IN, TAIL
  theme.ts
  camera/path.ts  camera/spline.ts  camera/Stage.tsx
  audio/useBass.ts
  data/clip.json  lyrics-timing.json  lyrics-overrides.json
  editor/ Window.tsx ProjectPanel.tsx Tabs.tsx CodeView.tsx Terminal.tsx StatusBar.tsx Autocomplete.tsx Diagnostic.tsx
  lyrics/ LyricLine.tsx treatments/*.tsx
  fx/ Snow.tsx Grain.tsx Vignette.tsx Particles.tsx
  scenes/ Intro.tsx Lyrics.tsx Outro.tsx Credits.tsx
  code/ snippets.ts highlight.ts
scripts/ align-lyrics.ts  cut-audio.ts
rust-demo/                     # real crate (if toolchain available)
```

---

## 11. Workflow and verification

1. Load the skills (section 0). Install Remotion packages at the **same version** as `remotion`.
2. Do the audio + alignment pipeline first (sections 2 and 6.1). Render `LyricsDebug` stills at the start of a few lines and confirm they match.
3. Build the editor UI, then the camera, then intro, lyrics, outro.
4. After each part: `npx tsc --noEmit`, then render 3+ stills at key frames (`npx remotion still MerryRustmas out/check.png --frame=<n>`) and **look at them**: clipped text, overlaps, low contrast, illegible angles. Fix before moving on.
5. Preview render at `--scale=0.5` before the final render:
   ```
   npx remotion render MerryRustmas out/merry-rustmas.mp4 --codec=h264 --crf=16
   ```
6. Report to the user: final duration, clip start/end in the original song, any low-confidence lyric lines, which skills were used or missing, and how to tweak `lyrics-overrides.json` and `camera/path.ts`.

---

## 12. Quality checklist

- [ ] Only the requested section of the song is used; clean fade in/out
- [ ] Every lyric line from `lyrics.txt` appears verbatim, first word within ±1 frame
- [ ] Treatments vary; the final line has the hero treatment
- [ ] Camera moves in multiple directions, continuous velocity, never the same direction twice in a row, text legible while read
- [ ] Intro shows folders and multiple `.rs` files being created; outro shows a real-looking release build
- [ ] Editor looks Zed-inspired with no Zed branding
- [ ] Rust code is valid and consistent; ASCII tree matches the code
- [ ] Smooth at 90 fps: no pops, no flicker, no `Math.random`, no CSS animation
- [ ] Credits present; `tsc` clean; render finishes without warnings