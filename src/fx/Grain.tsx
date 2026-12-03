import { random, useCurrentFrame } from "remotion";

export const Grain = ({ opacity = 0.045 }: { opacity?: number }) => {
  const frame = useCurrentFrame();
  const shiftX = Math.round((random(`grain-x-${frame % 12}`) - 0.5) * 40);
  const shiftY = Math.round((random(`grain-y-${frame % 12}`) - 0.5) * 40);

  return (
    <div
      style={{
        position: "absolute",
        inset: -40,
        pointerEvents: "none",
        opacity,
        transform: `translate(${shiftX}px, ${shiftY}px)`,
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.35) 1px, transparent 0)",
        backgroundSize: "14px 14px",
        backgroundPosition: "0 0, 7px 7px",
      }}
    />
  );
};
