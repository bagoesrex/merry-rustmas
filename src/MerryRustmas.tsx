import { Audio } from "@remotion/media";
import { TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import type { LineTiming } from "../scripts/align-core";
import { useBassEnergy } from "./audio/useBass";
import { buildCameraPath } from "./camera/path";
import type { HighlightedLine } from "./code/highlight";
import { Credits } from "./scenes/Credits";
import { Intro } from "./scenes/Intro";
import { LyricsScene } from "./scenes/Lyrics";
import { Outro } from "./scenes/Outro";
import { computeSceneTimings } from "./timing";

export type MerryRustmasProps = {
  lines: LineTiming[];
  clipDurationSec: number;
  leadInSec: number;
  tailSec: number;
  highlightedFiles: Record<string, HighlightedLine[]>;
};

export const MerryRustmas = ({
  lines,
  clipDurationSec,
  leadInSec,
  tailSec,
  highlightedFiles,
}: MerryRustmasProps) => {
  const { fps } = useVideoConfig();

  const {
    transitionTiming,
    introFrames,
    lyricsStartFrame,
    audioStartFrame,
    lyricsFrames,
    outroStartFrame,
    outroFrames,
    creditsFrames,
    totalFrames,
  } = computeSceneTimings(fps, clipDurationSec, leadInSec, tailSec);

  const audioSrc = staticFile("audio/clip.mp3");
  const bassEnergy = useBassEnergy(audioSrc, audioStartFrame);
  const keyframes = buildCameraPath(
    audioStartFrame / fps,
    lines,
    totalFrames / fps,
  );

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", backgroundColor: "#0D0F13" }}>
      <Sequence from={audioStartFrame}>
        <Audio src={audioSrc} />
      </Sequence>

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={introFrames}>
          <Intro
            keyframes={keyframes}
            highlightedFiles={highlightedFiles}
            bassEnergy={bassEnergy}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        <TransitionSeries.Sequence durationInFrames={lyricsFrames}>
          <LyricsScene
            keyframes={keyframes}
            lines={lines}
            highlightedFiles={highlightedFiles}
            sceneOffsetFrames={lyricsStartFrame}
            audioStartFrame={audioStartFrame}
            bassEnergy={bassEnergy}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        <TransitionSeries.Sequence durationInFrames={outroFrames}>
          <Outro
            keyframes={keyframes}
            sceneOffsetFrames={outroStartFrame}
            bassEnergy={bassEnergy}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        <TransitionSeries.Sequence durationInFrames={creditsFrames}>
          <Credits />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </div>
  );
};
