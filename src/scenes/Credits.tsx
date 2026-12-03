import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain } from "../fx/Grain";
import { Snow } from "../fx/Snow";
import { Vignette } from "../fx/Vignette";
import { FONT_CODE, FONT_DISPLAY, PALETTE } from "../theme";

export const Credits = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, Math.round(0.45 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const fadeOut = interpolate(
    frame,
    [durationInFrames - Math.round(0.45 * fps), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );

  const opacity = Math.min(fadeIn, fadeOut);
  const rise = interpolate(frame, [0, Math.round(0.6 * fps)], [18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#0D0F13",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        overflow: "hidden",
      }}
    >
      <Snow count={24} layer="far" opacityMultiplier={0.7} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          opacity,
          transform: `translateY(${rise}px)`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 40,
            fontWeight: 700,
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
          }}
        >
          Music: Bleachers — &ldquo;Merry Christmas, Please Don&rsquo;t Call&rdquo;
        </div>
        <div
          style={{
            fontFamily: FONT_CODE,
            fontSize: 24,
            color: PALETTE.gold,
          }}
        >
          Made with Rust 🦀 + Remotion
        </div>
      </div>

      <Grain opacity={0.035} />
      <Vignette strength={0.65} />
    </div>
  );
};
