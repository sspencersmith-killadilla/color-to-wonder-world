// World themes: each restyles the same four zones (space, sky, kingdom grounds, ocean)
// so every character keeps working. Add a theme by adding an entry here.

export type Landmark = "castle" | "lighthouse" | "moonbase" | "town";

export interface ThemeDef {
  id: string;
  label: string;
  emoji: string;
  landmark: Landmark;
  /** Fireflies / floating sparkles over the grounds. */
  sparkles: boolean;
  c: {
    space: string; space2: string; skyTop: string; sky: string; sun: string;
    nebula: string[]; mountain: string; snow: string; hillFar: string; hillNear: string; tree: string;
    grass: string; grass2: string; path: string; flowers: string[];
    sea: string; seaDeep: string; sand: string; coral: string[]; kelp: string[];
    stone: string; stoneShade: string; roof: string; flag: string; trim: string;
    cloud: string; cloudAlpha: number;
  };
}

export const THEMES: ThemeDef[] = [
  {
    id: "storybook", label: "Storybook Classic", emoji: "🏰", landmark: "castle", sparkles: false,
    c: {
      space: "#140f3a", space2: "#3b2f86", skyTop: "#6fb7ff", sky: "#c9f0ff", sun: "255,240,170",
      nebula: ["#ff7eb6", "#7b61ff"], mountain: "#9fb8d9", snow: "#ffffff", hillFar: "#8fd19e", hillNear: "#6cc66a", tree: "#3f9f5a",
      grass: "#6cc66a", grass2: "#3fa35a", path: "rgba(240,215,160,0.7)", flowers: ["#ffd23f", "#ff7eb6", "#ffffff", "#ff8a3d"],
      sea: "#2cc3d6", seaDeep: "#0b4f8a", sand: "#e9d39a", coral: ["#ff7a8a", "#ffb347", "#c774e8"], kelp: ["#2e9e5b", "#3cb371", "#1f7a4d"],
      stone: "#efe3cf", stoneShade: "#cdbb9f", roof: "#e8556d", flag: "#ffcc33", trim: "#8a7457",
      cloud: "255,255,255", cloudAlpha: 0.95,
    },
  },
  {
    id: "ocean-reef", label: "Ocean Reef", emoji: "🐚", landmark: "lighthouse", sparkles: false,
    c: {
      space: "#0d2a4a", space2: "#1e5a8a", skyTop: "#5fd0e8", sky: "#d8fbff", sun: "255,236,180",
      nebula: ["#6ff0e0", "#5fa8ff"], mountain: "#8fc9d8", snow: "#f4ffff", hillFar: "#f3dfa6", hillNear: "#ead08a", tree: "#3fae7a",
      grass: "#f2d98f", grass2: "#e2bf6d", path: "rgba(255,250,230,0.7)", flowers: ["#ff8fa3", "#ffffff", "#ffd23f", "#7fe3d0"],
      sea: "#19d3d0", seaDeep: "#063b75", sand: "#f6e2a8", coral: ["#ff5d8f", "#ff9f40", "#b06cff", "#ffd23f"], kelp: ["#1fa36a", "#38c784", "#12805a"],
      stone: "#ffffff", stoneShade: "#d9e4ea", roof: "#ff5a5f", flag: "#ff5a5f", trim: "#5b6b7a",
      cloud: "255,255,255", cloudAlpha: 0.9,
    },
  },
  {
    id: "outer-space", label: "Outer Space", emoji: "🌌", landmark: "moonbase", sparkles: true,
    c: {
      space: "#05031a", space2: "#1a0f4a", skyTop: "#2b1d6e", sky: "#5b3fa8", sun: "190,170,255",
      nebula: ["#ff4fd8", "#4fd8ff", "#8a5cff"], mountain: "#3b2f6e", snow: "#c9c2ff", hillFar: "#8d8aa8", hillNear: "#a7a4c0", tree: "#6a6690",
      grass: "#b9b6cf", grass2: "#86839e", path: "rgba(230,225,255,0.35)", flowers: ["#9cf6ff", "#ff9ff3", "#fff6c9"],
      sea: "#3b2fa0", seaDeep: "#0d0838", sand: "#7d74b8", coral: ["#ff4fd8", "#4fd8ff", "#ffe066"], kelp: ["#7b61ff", "#a68bff", "#5a3fd8"],
      stone: "#e6e9f2", stoneShade: "#b6bccc", roof: "#4fd8ff", flag: "#ff4fd8", trim: "#5c6480",
      cloud: "200,190,255", cloudAlpha: 0.25,
    },
  },
  {
    id: "enchanted-kingdom", label: "Enchanted Kingdom", emoji: "🧚", landmark: "castle", sparkles: true,
    c: {
      space: "#1d0b3a", space2: "#4a1f7a", skyTop: "#b07be0", sky: "#ffd1e8", sun: "255,210,240",
      nebula: ["#ff9ff3", "#ffd23f"], mountain: "#a58bd1", snow: "#fff0fb", hillFar: "#7fcfa8", hillNear: "#5cbf8a", tree: "#2f8f6a",
      grass: "#5cc48a", grass2: "#2f9a6a", path: "rgba(255,230,190,0.7)", flowers: ["#ff9ff3", "#ffd23f", "#ffffff", "#b48cff"],
      sea: "#5ab8e0", seaDeep: "#2a2a8a", sand: "#f0d9b5", coral: ["#ff9ff3", "#b48cff", "#ffd23f"], kelp: ["#2fae8a", "#48c9a0", "#1f8a6a"],
      stone: "#f7eefc", stoneShade: "#d8c6e8", roof: "#8e5cff", flag: "#2bc4c4", trim: "#7a6390",
      cloud: "255,240,250", cloudAlpha: 0.9,
    },
  },
  {
    id: "sunny-town", label: "Sunny Town", emoji: "🏡", landmark: "town", sparkles: false,
    c: {
      space: "#1a2a6c", space2: "#3d5bd1", skyTop: "#7cc8ff", sky: "#e6f7ff", sun: "255,236,150",
      nebula: ["#9cd1ff", "#ffffff"], mountain: "#a9c7e8", snow: "#ffffff", hillFar: "#a8dc8a", hillNear: "#86cc6a", tree: "#4aa35a",
      grass: "#86d06a", grass2: "#5cb44f", path: "rgba(220,220,220,0.8)", flowers: ["#ffd23f", "#ff6b6b", "#ffffff", "#4da3ff"],
      sea: "#3cc0e8", seaDeep: "#145a9a", sand: "#ecd8a0", coral: ["#ff7a8a", "#ffb347"], kelp: ["#2e9e5b", "#3cb371"],
      stone: "#fff4e0", stoneShade: "#e8d2b0", roof: "#e8556d", flag: "#ffcc33", trim: "#7a6450",
      cloud: "255,255,255", cloudAlpha: 0.95,
    },
  },
];

export const THEME_IDS = THEMES.map((t) => t.id);
export const DEFAULT_THEME = "storybook";
export function getTheme(id: string | null | undefined): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}
