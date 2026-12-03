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
