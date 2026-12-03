export type CameraPose = {
  rotX: number;
  rotY: number;
  rotZ: number;
  x: number;
  y: number;
  z: number;
};

export type CameraKeyframe = CameraPose & {
  t: number; // seconds from start of composition
};

const hermite = (
  p0: number,
  p1: number,
  m0: number,
  m1: number,
  u: number,
  dt: number,
): number => {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * p0 + h10 * dt * m0 + h01 * p1 + h11 * dt * m1;
};

const computeTangent = (
  kfs: CameraKeyframe[],
  idx: number,
  axis: keyof CameraPose,
): number => {
  const n = kfs.length;
  if (n < 2) return 0;
  if (idx === 0) {
    const dt = Math.max(0.05, kfs[1].t - kfs[0].t);
    return ((kfs[1][axis] - kfs[0][axis]) / dt) * 0.6;
  }
  if (idx === n - 1) {
    const dt = Math.max(0.05, kfs[n - 1].t - kfs[n - 2].t);
    return ((kfs[n - 1][axis] - kfs[n - 2][axis]) / dt) * 0.6;
  }
  const dtTotal = Math.max(0.05, kfs[idx + 1].t - kfs[idx - 1].t);
  return (kfs[idx + 1][axis] - kfs[idx - 1][axis]) / dtTotal;
};

export const evaluateCatmullRom = (
  keyframes: CameraKeyframe[],
  tSec: number,
): CameraPose => {
  if (keyframes.length === 0) {
    return { rotX: 0, rotY: 0, rotZ: 0, x: 0, y: 0, z: 0 };
  }
  if (keyframes.length === 1 || tSec <= keyframes[0].t) {
    const { rotX, rotY, rotZ, x, y, z } = keyframes[0];
    return { rotX, rotY, rotZ, x, y, z };
  }
  const last = keyframes[keyframes.length - 1];
  if (tSec >= last.t) {
    const { rotX, rotY, rotZ, x, y, z } = last;
    return { rotX, rotY, rotZ, x, y, z };
  }

  let seg = 0;
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (tSec >= keyframes[i].t && tSec <= keyframes[i + 1].t) {
      seg = i;
      break;
    }
  }

  const k0 = keyframes[seg];
  const k1 = keyframes[seg + 1];
  const dt = Math.max(0.001, k1.t - k0.t);
  const u = (tSec - k0.t) / dt;

  const evalAxis = (axis: keyof CameraPose) =>
    hermite(
      k0[axis],
      k1[axis],
      computeTangent(keyframes, seg, axis),
      computeTangent(keyframes, seg + 1, axis),
      u,
      dt,
    );

  const clamp = (v: number, limit: number) =>
    Math.max(-limit, Math.min(limit, v));

  return {
    rotX: clamp(evalAxis("rotX"), 25),
    rotY: clamp(evalAxis("rotY"), 25),
    rotZ: clamp(evalAxis("rotZ"), 4),
    x: evalAxis("x"),
    y: evalAxis("y"),
    z: evalAxis("z"),
  };
};
