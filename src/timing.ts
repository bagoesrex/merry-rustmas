import { springTiming } from "@remotion/transitions";
import { Easing } from "remotion";

export const FPS = 90 as const;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const INTRO_SEC = 9;
export const OUTRO_SEC = 8;
export const CREDITS_SEC = 2;

export const LEAD_IN_SEC = 1.5;
export const TAIL_SEC = 4.0;

export const sec = (s: number, fps: number = FPS): number => Math.round(s * fps);

export const DEFAULT_EASING = Easing.bezier(0.16, 1, 0.3, 1);

export const computeSceneTimings = (
  fps: number,
  clipDurationSec: number,
  leadInSec: number,
  tailSec: number,
) => {
  const transitionTiming = springTiming({ config: { damping: 200 } });
  const trFrames = transitionTiming.getDurationInFrames({ fps });

  const introFrames = sec(INTRO_SEC, fps);
  const lyricsStartFrame = introFrames - trFrames;
  const audioStartFrame = Math.max(0, lyricsStartFrame - sec(leadInSec, fps));

  const lyricsFrames = Math.max(
    sec(2, fps),
    sec(clipDurationSec - leadInSec - tailSec + 0.5, fps),
  );
  const outroStartFrame = lyricsStartFrame + lyricsFrames - trFrames;
  const outroFrames = sec(OUTRO_SEC, fps);
  const creditsFrames = sec(CREDITS_SEC, fps);

  const totalFrames =
    introFrames + lyricsFrames + outroFrames + creditsFrames - 3 * trFrames;

  return {
    transitionTiming,
    trFrames,
    introFrames,
    lyricsStartFrame,
    audioStartFrame,
    lyricsFrames,
    outroStartFrame,
    outroFrames,
    creditsFrames,
    totalFrames,
  };
};
