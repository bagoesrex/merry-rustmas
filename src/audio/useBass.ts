import { useAudioData, visualizeAudio } from "@remotion/media-utils";
import { useCurrentFrame, useVideoConfig } from "remotion";

export const useBassEnergy = (
  audioSrc: string,
  clipOffsetFrames: number,
): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audioData = useAudioData(audioSrc);

  if (!audioData) return 0;

  const relFrame = frame - clipOffsetFrames;
  const clipMaxFrame = Math.floor(audioData.durationInSeconds * fps) - 1;
  if (relFrame < 0 || relFrame > clipMaxFrame) return 0;

  const offsets = [-2, -1, 0, 1, 2];
  let total = 0;
  let count = 0;

  for (const delta of offsets) {
    const f = Math.max(0, Math.min(clipMaxFrame, relFrame + delta));
    const spectrum = visualizeAudio({
      fps,
      frame: f,
      audioData,
      numberOfSamples: 64,
      smoothing: true,
    });
    const lowBins = spectrum.slice(0, 6);
    const avg =
      lowBins.reduce((sum, val) => sum + val, 0) / Math.max(1, lowBins.length);
    total += avg;
    count++;
  }

  const raw = total / Math.max(1, count);
  return Math.max(0, Math.min(1, raw * 2.4));
};
