import { Composition, type CalculateMetadataFunction } from "remotion";
import type { LineTiming } from "../scripts/align-core";
import { highlightRustCode, type HighlightedLine } from "./code/highlight";
import { PROJECT_FILES } from "./code/snippets";
import clipData from "./data/clip.json";
import timingData from "./data/lyrics-timing.json";
import { LyricsDebug, type LyricsDebugProps } from "./LyricsDebug";
import {
  MerryRustmas,
  type MerryRustmasProps,
} from "./MerryRustmas";
import { FPS, HEIGHT, WIDTH, computeSceneTimings, sec } from "./timing";

const calculateMainMetadata: CalculateMetadataFunction<
  MerryRustmasProps
> = async () => {
  const entries = await Promise.all(
    PROJECT_FILES.map(async (file) => [
      file.path,
      await highlightRustCode(file.code, file.lang),
    ]),
  );
  const highlightedFiles: Record<string, HighlightedLine[]> =
    Object.fromEntries(entries);

  const lines = timingData.lines as LineTiming[];
  const { totalFrames } = computeSceneTimings(
    FPS,
    clipData.durationSec,
    clipData.leadIn,
    clipData.tail,
  );

  return {
    durationInFrames: totalFrames,
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    props: {
      lines,
      clipDurationSec: clipData.durationSec,
      leadInSec: clipData.leadIn,
      tailSec: clipData.tail,
      highlightedFiles,
    },
  };
};

const calculateDebugMetadata: CalculateMetadataFunction<
  LyricsDebugProps
> = async () => {
  return {
    durationInFrames: Math.max(1, sec(clipData.durationSec, FPS)),
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    props: {
      lines: timingData.lines as LineTiming[],
      clipDurationSec: clipData.durationSec,
    },
  };
};

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="MerryRustmas"
        component={MerryRustmas}
        durationInFrames={sec(45, FPS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          lines: timingData.lines as LineTiming[],
          clipDurationSec: clipData.durationSec,
          leadInSec: clipData.leadIn,
          tailSec: clipData.tail,
          highlightedFiles: {},
        }}
        calculateMetadata={calculateMainMetadata}
      />

      <Composition
        id="LyricsDebug"
        component={LyricsDebug}
        durationInFrames={Math.max(1, sec(clipData.durationSec, FPS))}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          lines: timingData.lines as LineTiming[],
          clipDurationSec: clipData.durationSec,
        }}
        calculateMetadata={calculateDebugMetadata}
      />
    </>
  );
};
