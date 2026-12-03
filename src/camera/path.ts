import type { LineTiming } from "../../scripts/align-core";
import type { CameraKeyframe } from "./spline";

// User-editable camera keyframe generator.
// Choreography rules:
// - Alternates yaw/pitch/dolly/roll directions across consecutive moves.
// - Bounds: |rotX|, |rotY| <= 25 deg, |rotZ| <= 4 deg.
// - During active lyric lines, angle eases to <= 12 deg for crisp legibility.
// - Major transitions anticipate ~0.3s before the target lyric line.
export const buildCameraPath = (
  clipOffsetSec: number,
  lines: LineTiming[],
  totalDurationSec: number,
): CameraKeyframe[] => {
  const kfs: CameraKeyframe[] = [];
  const introEnd = clipOffsetSec;

  // Intro: angled hero reveal -> opposite sweep -> settle onto main.rs for line 0
  kfs.push({
    t: 0,
    rotX: 8,
    rotY: -16,
    rotZ: -2.0,
    x: -70,
    y: 24,
    z: -240,
  });

  if (introEnd > 3.5) {
    kfs.push({
      t: Math.max(1.8, introEnd * 0.45),
      rotX: -6,
      rotY: 13,
      rotZ: 1.8,
      x: 55,
      y: -18,
      z: 40,
    });
  }

  // Anticipation move ~0.3s before first lyric line
  const firstLineAbs =
    lines.length > 0 ? clipOffsetSec + lines[0].start : introEnd;
  const anticipate0 = Math.max(2.6, firstLineAbs - 0.3);
  kfs.push({
    t: anticipate0,
    rotX: 4.5,
    rotY: -7.5,
    rotZ: -1.1,
    x: -22,
    y: 10,
    z: 90,
  });

  // Alternating legible poses across lyric lines (max <= 12 deg combined angle)
  const patterns: Array<Omit<CameraKeyframe, "t">> = [
    { rotX: 3.2, rotY: -6.5, rotZ: -0.9, x: -16, y: 8, z: 120 },
    { rotX: -4.0, rotY: 7.0, rotZ: 1.1, x: 22, y: -12, z: 165 },
    { rotX: 5.0, rotY: -5.5, rotZ: -1.4, x: -24, y: 14, z: 70 },
    { rotX: -3.2, rotY: 6.2, rotZ: 0.8, x: 18, y: -10, z: 180 },
    { rotX: 4.5, rotY: -7.5, rotZ: -1.2, x: -28, y: 6, z: 85 },
    { rotX: -4.8, rotY: 5.0, rotZ: 1.3, x: 14, y: -14, z: 145 },
  ];

  lines.forEach((line, idx) => {
    const startAbs = clipOffsetSec + line.start;
    const endAbs = clipOffsetSec + line.end;
    const pose = patterns[idx % patterns.length];
    const nextStartAbs =
      idx + 1 < lines.length ? clipOffsetSec + lines[idx + 1].start : endAbs + 0.5;

    // Land from anticipation move shortly after line start
    const landT = Math.max(kfs[kfs.length - 1].t + 0.3, startAbs + 0.35);
    kfs.push({
      t: landT,
      ...pose,
    });

    // Hold/drift gently during the line until 0.3s before the next line (anticipation start)
    const driftT = Math.max(landT + 0.3, nextStartAbs - 0.3);
    if (idx < lines.length - 1 && driftT > landT + 0.35) {
      kfs.push({
        t: driftT,
        rotX: pose.rotX + (pose.rotX >= 0 ? -0.9 : 0.9),
        rotY: pose.rotY, // orthogonal yaw hold so direction differs from next move
        rotZ: pose.rotZ * 0.6,
        x: pose.x + (idx % 2 === 0 ? 8 : -8),
        y: pose.y + (idx % 2 === 0 ? -6 : 6),
        z: pose.z + (idx % 2 === 0 ? -24 : 24),
      });
    }
  });

  // Outro: wide 3D pull-back floating in space, alternating direction from last line
  const lastKf = kfs[kfs.length - 1];
  const outroStart = Math.max(
    lastKf.t + 0.5,
    totalDurationSec - 7.5,
  );
  const signY = lastKf.rotY >= 0 ? -1 : 1;
  const signX = lastKf.rotX >= 0 ? -1 : 1;

  kfs.push({
    t: outroStart,
    rotX: signX * 10,
    rotY: signY * 15,
    rotZ: -signY * 2.2,
    x: signY * 60,
    y: -30,
    z: -320,
  });

  kfs.push({
    t: Math.max(outroStart + 1.5, totalDurationSec - 2.0),
    rotX: -signX * 7,
    rotY: -signY * 11,
    rotZ: signY * 1.6,
    x: -signY * 45,
    y: 22,
    z: -620,
  });

  kfs.push({
    t: totalDurationSec,
    rotX: signX * 5,
    rotY: signY * 8,
    rotZ: 0,
    x: 0,
    y: 0,
    z: -760,
  });

  return kfs;
};
