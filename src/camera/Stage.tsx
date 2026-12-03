import type { ReactNode } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { evaluateCatmullRom, type CameraKeyframe } from "./spline";

export type StageProps = {
  keyframes: CameraKeyframe[];
  bassEnergy?: number;
  editorBlurPx?: number;
  farLayer: ReactNode;
  editorLayer: ReactNode;
  foregroundLayer?: ReactNode;
  nearLayer?: ReactNode;
};

export const Stage = ({
  keyframes,
  bassEnergy = 0,
  editorBlurPx = 0,
  farLayer,
  editorLayer,
  foregroundLayer,
  nearLayer,
}: StageProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const pose = evaluateCatmullRom(keyframes, t);

  // Constant subtle multi-axis micro-drift so the frame is never dead still
  const driftX = Math.sin(t * 0.71) * 5 + Math.cos(t * 0.37) * 2.5;
  const driftY = Math.cos(t * 0.53) * 4 + Math.sin(t * 0.29) * 2;
  const driftRotZ = Math.sin(t * 0.41) * 0.35;

  // Bass energy adds at most +1.5% scale pulse
  const bassScale = 1 + Math.min(1, Math.max(0, bassEnergy)) * 0.015;

  // Depth of field blur on far layer responds to camera Z distance
  const farBlur = Math.max(1.5, Math.min(6, 2.5 + (-pose.z / 300) * 1.2));

  // Inverse camera transform applied to world container
  const worldTransform = [
    `scale(${bassScale.toFixed(4)})`,
    `translate3d(${(-pose.x + driftX).toFixed(2)}px, ${(-pose.y + driftY).toFixed(2)}px, ${pose.z.toFixed(2)}px)`,
    `rotateZ(${(-pose.rotZ + driftRotZ).toFixed(3)}deg)`,
    `rotateX(${(-pose.rotX).toFixed(3)}deg)`,
    `rotateY(${(-pose.rotY).toFixed(3)}deg)`,
  ].join(" ");

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        backgroundColor: PALETTE.bg,
        perspective: "2000px",
        perspectiveOrigin: "50% 50%",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          transform: worldTransform,
        }}
      >
        {/* Far background layer */}
        <div
          style={{
            position: "absolute",
            inset: -420,
            transform: "translateZ(-520px) scale(1.38)",
            filter: `blur(${farBlur.toFixed(2)}px)`,
            pointerEvents: "none",
          }}
        >
          {farLayer}
        </div>

        {/* Editor window layer at z = 0 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "translateZ(0px)",
            filter:
              editorBlurPx > 0.05
                ? `blur(${editorBlurPx.toFixed(2)}px)`
                : undefined,
          }}
        >
          {editorLayer}
        </div>

        {/* Floating 3D lyric layer */}
        {foregroundLayer && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              transformStyle: "preserve-3d",
              transform: "translateZ(260px)",
              pointerEvents: "none",
            }}
          >
            {foregroundLayer}
          </div>
        )}

        {/* Near snow / particles */}
        {nearLayer && (
          <div
            style={{
              position: "absolute",
              inset: -120,
              transform: "translateZ(420px) scale(0.8)",
              pointerEvents: "none",
            }}
          >
            {nearLayer}
          </div>
        )}
      </div>
    </div>
  );
};
