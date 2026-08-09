import * as stylex from "@stylexjs/stylex";

/**
 * Color design tokens for Chirp UI
 * Based on the Tailwind color palette used in the original design
 */
export const colors = stylex.defineVars({
	// White
	white: "#ffffff",

	// Gray scale
	gray50: "#f9fafb",
	gray100: "#f3f4f6",
	gray200: "#e5e7eb",
	gray300: "#d1d5db",
	gray400: "#9ca3af",
	gray500: "#6b7280",
	gray600: "#4b5563",
	gray700: "#374151",
	gray800: "#1f2937",
	gray900: "#111827",

	// Slate scale (for admin dark theme)
	slate200: "#e2e8f0",
	slate300: "#cbd5e1",
	slate400: "#94a3b8",
	slate500: "#64748b",
	slate600: "#475569",
	slate700: "#334155",
	slate750: "#293548",
	slate800: "#1e293b",
	slate900: "#0f172a",

	// Blue (Primary)
	blue50: "#eff6ff",
	blue100: "#dbeafe",
	blue200: "#bfdbfe",
	blue400: "#60a5fa",
	blue500: "#3b82f6",
	blue600: "#2563eb",
	blue700: "#1d4ed8",
	blue900: "#1e3a8a",

	// Purple
	purple500: "#a855f7",
	purple600: "#9333ea",

	// Red (Error/Destructive)
	red50: "#fef2f2",
	red200: "#fecaca",
	red400: "#f87171",
	red500: "#ef4444",
	red600: "#dc2626",
	red700: "#b91c1c",
	red900: "#7f1d1d",

	// Pink
	pink500: "#ec4899",
	rose500: "#f43f5e",
	fuchsia500: "#d946ef",

	// Green/Teal
	emerald500: "#10b981",
	teal500: "#14b8a6",
	green400: "#4ade80",
	green500: "#22c55e",
	green600: "#16a34a",
	green700: "#15803d",
	green900: "#14532d",
	cyan500: "#06b6d4",

	// Yellow
	yellow500: "#eab308",
	yellow600: "#ca8a04",

	// Orange/Amber
	amber500: "#f59e0b",
	orange500: "#f97316",

	// Indigo
	indigo500: "#6366f1",

	// Transparent variations (for shadows and overlays)
	transparent: "transparent",
	blackAlpha10: "rgba(0, 0, 0, 0.1)",
	blackAlpha25: "rgba(0, 0, 0, 0.25)",
	blueAlpha25: "rgba(59, 130, 246, 0.25)",
	blueAlpha40: "rgba(59, 130, 246, 0.4)",
});

const DARK = "@media (prefers-color-scheme: dark)";

/**
 * Semantic color tokens for common use cases.
 *
 * These adapt to the user's colour scheme automatically via
 * `stylex.types.color()` - no JS, no theme provider. Always reach for a
 * semantic token over a raw palette entry: the palette is a fixed set of
 * constants, so anything built directly on it (a `white` surface, a `gray900`
 * label) breaks the moment the page renders in dark mode.
 */
export const semanticColors = stylex.defineVars({
	// Text
	textPrimary: stylex.types.color({ default: "#111827", [DARK]: "#f1f5f9" }),
	textSecondary: stylex.types.color({ default: "#4b5563", [DARK]: "#94a3b8" }),
	textTertiary: stylex.types.color({ default: "#9ca3af", [DARK]: "#64748b" }),
	textMuted: stylex.types.color({ default: "#6b7280", [DARK]: "#64748b" }),
	textOnPrimary: stylex.types.color({ default: "#ffffff", [DARK]: "#ffffff" }),

	// Backgrounds
	bgPrimary: stylex.types.color({ default: "#ffffff", [DARK]: "#0f172a" }),
	bgSecondary: stylex.types.color({ default: "#f3f4f6", [DARK]: "#1e293b" }),
	bgTertiary: stylex.types.color({ default: "#f9fafb", [DARK]: "#1e293b" }),
	bgHover: stylex.types.color({ default: "#f3f4f6", [DARK]: "#293548" }),

	// Surfaces
	surfaceCard: stylex.types.color({ default: "#ffffff", [DARK]: "rgba(30, 41, 59, 0.6)" }),

	// Borders
	borderLight: stylex.types.color({ default: "#f3f4f6", [DARK]: "rgba(51, 65, 85, 0.5)" }),
	borderDefault: stylex.types.color({ default: "#e5e7eb", [DARK]: "rgba(51, 65, 85, 0.6)" }),
	borderSubtle: stylex.types.color({
		default: "rgba(226, 232, 240, 0.6)",
		[DARK]: "rgba(51, 65, 85, 0.5)",
	}),
	borderFocus: stylex.types.color({ default: "#3b82f6", [DARK]: "#818cf8" }),

	// Interactive
	primary: stylex.types.color({ default: "#3b82f6", [DARK]: "#6366f1" }),
	primaryHover: stylex.types.color({ default: "#2563eb", [DARK]: "#818cf8" }),
	primaryActive: stylex.types.color({ default: "#1d4ed8", [DARK]: "#4f46e5" }),

	// Feedback
	error: stylex.types.color({ default: "#dc2626", [DARK]: "#f87171" }),
	errorLight: stylex.types.color({ default: "#fef2f2", [DARK]: "rgba(239, 68, 68, 0.1)" }),
	success: stylex.types.color({ default: "#10b981", [DARK]: "#4ade80" }),
	warning: stylex.types.color({ default: "#f59e0b", [DARK]: "#fbbf24" }),

	// Accent tints - soft backgrounds for chips, badges and hover states.
	tintRed: stylex.types.color({
		default: "rgba(239, 68, 68, 0.09)",
		[DARK]: "rgba(248, 113, 113, 0.16)",
	}),
	tintNeutral: stylex.types.color({
		default: "rgba(100, 116, 139, 0.08)",
		[DARK]: "rgba(148, 163, 184, 0.12)",
	}),
});
