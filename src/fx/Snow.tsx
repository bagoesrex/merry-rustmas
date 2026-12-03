import { random, useCurrentFrame, useVideoConfig } from "remotion";
import { HEIGHT, WIDTH } from "../timing";

export type SnowProps = {
  count?: number;
  layer: "far" | "near";
  opacityMultiplier?: number;
};

export const Snow = ({
  count = 40,
  layer,
  opacityMultiplier = 1,
}: SnowProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const speedScale = layer === "near" ? 1.5 : 0.7;
  const sizeBase = layer === "near" ? 5 : 2.5;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const seed = `${layer}-snow-${i}`;
        const x0 = random(`${seed}-x`) * WIDTH;
        const y0 = random(`${seed}-y`) * HEIGHT;
        const speedY = (35 + random(`${seed}-sy`) * 55) * speedScale;
        const swayAmp = 14 + random(`${seed}-sa`) * 28;
        const swayFreq = 0.4 + random(`${seed}-sf`) * 0.9;
        const size = sizeBase + random(`${seed}-sz`) * 3.5;
        const baseAlpha =
          (layer === "near" ? 0.25 : 0.14) + random(`${seed}-op`) * 0.25;

        const y = (y0 + t * speedY) % (HEIGHT + 80) - 40;
        const x =
          (x0 + Math.sin(t * swayFreq + i) * swayAmp + WIDTH) % WIDTH;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              backgroundColor:
                i % 7 === 0 ? "rgba(255, 209, 115, 0.9)" : "#E6EDF3",
              opacity: baseAlpha * opacityMultiplier,
            }}
          />
        );
      })}
    </div>
  );
};
