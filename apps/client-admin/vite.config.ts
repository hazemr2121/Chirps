import path from "node:path";
import stylexUnplugin from "@stylexjs/unplugin";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { fileURLToPath, URL } from "url";
import { defineConfig } from "vite";
import viteTsConfigPaths from "vite-tsconfig-paths";

const currentDir = fileURLToPath(new URL(".", import.meta.url));
const rootDir = path.resolve(currentDir, "../..");
const uiPackageDir = path.resolve(rootDir, "packages/ui/src");

const config = defineConfig(({ mode }) => ({
	resolve: {
		alias: {
			"@": path.resolve(currentDir, "src"),
			// Kept in sync with client-user so both apps resolve the shared
			// package identically.
			"@chirp/ui": uiPackageDir,
		},
	},
	plugins: [
		devtools({ eventBusConfig: { port: 42070 } }),
		nitro(),
		stylexUnplugin.vite({
			useCSSLayers: true,
			// Dev mode keeps readable debug class names and skips minification.
			// Hardcoding it to `true` shipped debug CSS in production builds.
			dev: mode !== "production",
			unstable_moduleResolution: {
				type: "commonJS",
				rootDir,
			},
		}),
		// this is the plugin that enables path aliases
		viteTsConfigPaths({
			projects: ["./tsconfig.json"],
		}),

		tanstackStart(),
		viteReact(),
	],
}));

export default config;
