import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";

export const PALETTE = {
  bg: "#1E2127",
  editor: "#282C34",
  panel: "#21252B",
  border: "#181A1F",
  currentLine: "#2C313C",
  text: "#ABB2BF",
  dim: "#5C6370",
  keyword: "#C678DD",
  func: "#61AFEF",
  string: "#98C379",
  type: "#E5C07B",
  number: "#D19A66",
  error: "#E06C75",
  accent: "#56B6C2",
  rust: "#F74C00",
  gold: "#FFD173",
} as const;

export const FONT_CODE_SIZE = 30;
export const FONT_CODE_LINE_HEIGHT = 1.55;

// Design choice (frontend-design): Space Grotesk (weights 700/800) pairs with
// JetBrains Mono because its geometric ink-traps and angular terminals echo
// monospace engineering precision while providing heavy, unmistakable stage
// contrast for floating 3D lyrics and the hero title.
const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["400", "500", "700"],
  subsets: ["latin"],
});

const spaceGrotesk = loadSpaceGrotesk("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export const FONT_CODE = jetBrainsMono.fontFamily;
export const FONT_DISPLAY = spaceGrotesk.fontFamily;
