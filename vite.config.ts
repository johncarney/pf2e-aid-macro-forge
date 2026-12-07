import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
  const isProduction = mode === "production";

  return {
    root: "src",
    base: "./",
    publicDir: "../static",
    build: {
      outDir: "../dist",
      // Only production builds start from an empty dist/, so development rebuilds keep the compiled packs.
      emptyOutDir: isProduction,
      sourcemap: true,
      minify: isProduction,
      lib: {
        entry: "module.ts",
        formats: ["es"],
        fileName: () => "module.js",
      },
      rolldownOptions: {
        output: {
          keepNames: true,
          manualChunks: undefined,
          codeSplitting: false,
        },
      },
    },
  };
});
