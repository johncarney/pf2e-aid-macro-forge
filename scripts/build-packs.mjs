/**
 * Compile the compendium packs' JSON sources in packs/<name>/ into the LevelDB packs Foundry loads, in dist/packs/<name>.
 *
 * Stop Foundry first if it has a world open that uses this module: Foundry holds the packs open while it runs.
 */
import fs from "node:fs";
import path from "node:path";
import { compilePack } from "@foundryvtt/foundryvtt-cli";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.join(root, "packs");
const outputDir = path.join(root, "dist", "packs");

for (const pack of fs.readdirSync(sourceDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  const output = path.join(outputDir, pack.name);
  fs.rmSync(output, { recursive: true, force: true });
  await compilePack(path.join(sourceDir, pack.name), output, { log: true });
}
