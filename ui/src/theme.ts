// Every color, font and size the UI uses lives here.
// applyTheme() turns each entry into a CSS variable, e.g. color.accent -> var(--color-accent).
export const theme = {
  color: {
    bg: "#fbfcfe",
    surface: "#ffffff",
    surfaceAlt: "#f4f6fa",
    border: "#e4e8ef",
    borderStrong: "#cfd6e2",
    text: "#0f1420",
    textMuted: "#3d4759",
    textFaint: "#5b6578",
    accent: "#5a7bd0",
    accentHover: "#4967b5",
    accentSoft: "#edf1fa",
    success: "#3f7a5c",
    successSoft: "#e7f0ea",
    warning: "#8f6d2f",
    warningSoft: "#f6f0e3",
    danger: "#b0554e",
    bubble: "#a9bce6",
    bubbleSoft: "#e6ecfa",
    folderBack: "#1f74e0",
    folderFront: "#6bb8ff",
    folderFrontLow: "#3b95f4",
    chunkPending: "#e4e8ef",
    chunkPartial: "#b9c7ec",
  },
  font: {
    sans: `"Inter", system-ui, -apple-system, "Segoe UI", sans-serif`,
    mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`,
  },
  radius: { sm: "4px", md: "8px" },
} as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

export function applyTheme() {
  const root = document.documentElement.style;
  for (const [group, values] of Object.entries(theme)) {
    for (const [key, value] of Object.entries(values)) {
      root.setProperty(`--${group}-${kebab(key)}`, value);
    }
  }
}
