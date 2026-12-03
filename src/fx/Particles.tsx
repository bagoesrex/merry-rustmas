import { Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { HEIGHT, WIDTH } from "../timing";

export type ParticlesProps = {
  startFrame: number;
  count?: number;
  bassEnergy?: number;
};

export const Particles = ({
  startFrame,
  count = 54,
  bassEnergy = 0,
}: ParticlesProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame) return null;
  const elapsed = (frame - startFrame) / fps;
  const progress = Math.min(1, elapsed / 2.6);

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
        const seed = `hero-particle-${i}`;
        const angle = random(`${seed}-a`) * Math.PI * 2;
        const dist = 260 + random(`${seed}-d`) * 840;
        const size = 4 + random(`${seed}-s`) * 7;
        const color =
          i % 3 === 0
            ? PALETTE.gold
            : i % 3 === 1
              ? PALETTE.rust
              : PALETTE.accent;

        const eased = Easing.bezier(0.16, 1, 0.3, 1)(progress);
        const cx = WIDTH / 2 + Math.cos(angle) * dist * eased;
        const cy = HEIGHT / 2 + Math.sin(angle) * dist * eased;
        const alpha = interpolate(progress, [0, 0.15, 0.75, 1], [0, 0.95, 0.7, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        const pulse = 1 + bassEnergy * 0.25;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx - size / 2,
              top: cy - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              backgroundColor: color,
              opacity: alpha,
              transform: `scale(${pulse})`,
              boxShadow: `0 0 ${size * 2.4}px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
};
