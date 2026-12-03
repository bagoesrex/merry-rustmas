import { Audio } from "@remotion/media";
import { useAudioData, visualizeAudioWaveform } from "@remotion/media-utils";
import { staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { LineTiming } from "../scripts/align-core";
import { getActiveLineIndex, getWordPhase } from "./lyrics/LyricLine";
import { FONT_CODE, FONT_DISPLAY, PALETTE } from "./theme";
import { HEIGHT, WIDTH } from "./timing";

export type LyricsDebugProps = {
  lines: LineTiming[];
  clipDurationSec: number;
};

export const LyricsDebug = ({ lines, clipDurationSec }: LyricsDebugProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clipSec = frame / fps;
  const audioData = useAudioData(staticFile("audio/clip.mp3"));

  const activeIdx = getActiveLineIndex(lines, clipSec);
  const activeLine = activeIdx >= 0 ? lines[activeIdx] : undefined;

  const windowSec = 6;
  const waveformSamples = audioData
    ? visualizeAudioWaveform({
        fps,
        frame,
        audioData,
        numberOfSamples: 120,
        windowInSeconds: windowSec,
      })
    : new Array(120).fill(0);

  return (
    <div
      style={{
        width: WIDTH,
        height: HEIGHT,
        backgroundColor: PALETTE.bg,
        color: PALETTE.text,
        fontFamily: FONT_CODE,
        padding: 48,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: `1px solid ${PALETTE.border}`,
          paddingBottom: 20,
        }}
      >
        <div>
          <div style={{ fontSize: 18, color: PALETTE.accent }}>
            LyricsDebug — Sync Verification
          </div>
          <div style={{ fontSize: 32, color: "#FFFFFF", fontWeight: 700 }}>
            Time: {clipSec.toFixed(3)}s / {clipDurationSec.toFixed(2)}s (frame{" "}
            {frame} @ {fps}fps)
          </div>
        </div>
        <div style={{ fontSize: 24, color: PALETTE.gold }}>
          Line: {activeIdx >= 0 ? `#${activeIdx}` : "LEAD-IN / TAIL"}
        </div>
      </div>

      {/* Active line + word timing boxes */}
      <div
        style={{
          backgroundColor: PALETTE.editor,
          border: `1px solid ${PALETTE.border}`,
          borderRadius: 12,
          padding: 36,
          minHeight: 280,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 48,
            fontWeight: 700,
            color: "#FFFFFF",
          }}
        >
          {activeLine ? activeLine.text : "(no active line)"}
        </div>

        {activeLine && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {activeLine.words.map((w, idx) => {
              const phase = getWordPhase(w, clipSec);
              const bg =
                phase === "active"
                  ? PALETTE.gold
                  : phase === "past"
                    ? PALETTE.string
                    : PALETTE.panel;
              const fg = phase === "upcoming" ? PALETTE.dim : "#111419";
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: bg,
                    color: fg,
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: `1px solid ${PALETTE.border}`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 26, fontWeight: 700 }}>{w.text}</span>
                  <span style={{ fontSize: 13 }}>
                    {w.start.toFixed(2)}s–{w.end.toFixed(2)}s
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sliding waveform + timeline */}
      <div
        style={{
          backgroundColor: PALETTE.panel,
          border: `1px solid ${PALETTE.border}`,
          borderRadius: 12,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 160,
            gap: 4,
          }}
        >
          {waveformSamples.map((amp, i) => {
            const h = Math.max(4, Math.min(150, Math.abs(amp) * 260));
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: h,
                  backgroundColor: PALETTE.accent,
                  borderRadius: 2,
                }}
              />
            );
          })}
        </div>

        {/* All lines overview bar */}
        <div
          style={{
            position: "relative",
            height: 38,
            backgroundColor: PALETTE.bg,
            borderRadius: 6,
            overflow: "hidden",
          }}
        >
          {lines.map((l) => {
            const leftPct = (l.start / Math.max(1, clipDurationSec)) * 100;
            const widthPct = Math.max(
              0.5,
              ((l.end - l.start) / Math.max(1, clipDurationSec)) * 100,
            );
            const isActive = l.index === activeIdx;
            return (
              <div
                key={l.index}
                style={{
                  position: "absolute",
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  top: 4,
                  bottom: 4,
                  borderRadius: 4,
                  backgroundColor: isActive
                    ? PALETTE.gold
                    : l.confidence < 0.6
                      ? PALETTE.error
                      : PALETTE.func,
                  opacity: isActive ? 1 : 0.6,
                }}
              />
            );
          })}

          <div
            style={{
              position: "absolute",
              left: `${Math.min(100, (clipSec / Math.max(1, clipDurationSec)) * 100)}%`,
              top: 0,
              bottom: 0,
              width: 3,
              backgroundColor: "#FFFFFF",
            }}
          />
        </div>
      </div>

      <Audio src={staticFile("audio/clip.mp3")} />
    </div>
  );
};
