# PF2e Aid Macro Forge

A [Foundry VTT](https://foundryvtt.com/) module for the Pathfinder Second Edition (PF2e) system that makes macros for the Aid reaction. Pick a skill once, and get a hotbar macro that rolls Aid with that skill and applies the bonus or penalty to the ally you're helping.

> **This module is redundant.** Its Create Aid Macro feature is now part of [PF2e Macros](https://foundryvtt.com/packages/pf2e-macros). Please use that module instead: this one will not be developed further.

## Requirements

- Foundry VTT v14
- The [Pathfinder Second Edition](https://foundryvtt.com/packages/pf2e) system

## Installation

In Foundry's **Add-on Modules** tab, choose **Install Module** and paste this manifest URL:

```
https://github.com/johncarney/pf2e-aid-macro-forge/releases/latest/download/module.json
```

Then enable **PF2e Aid Macro Forge** in your PF2e world.

## Usage

### Making an Aid macro

1. Open the **Compendium Packs** sidebar. In the **Aid Macro Forge** folder, open **Macros** and run **Create Aid Macro**, or drag it to your hotbar first.
2. Choose a skill. With your token selected, or a character assigned to your user, the list shows your character's skills, including Lore skills. Otherwise it shows the standard skills.
3. Choose **Create Macro**. An **Aid: _skill_** macro appears in your Macros directory; drag it to your hotbar.

Making a macro for a skill you already have an Aid macro for updates that macro instead of creating another.

### Aiding an ally

1. Select your token and target the ally you're helping.
2. Run your Aid macro, and set the DC. It starts at the standard DC 15.
3. Roll as usual. Shift-click the macro to skip PF2e's roll dialog (or show it, if you've turned it off), and Ctrl- or Cmd-click to roll blind.

On a success or critical success, the ally gets PF2e's **Effect: Aid** with the right bonus; on a critical failure, the penalty. The effect applies to their next skill check or attack roll and then removes itself.

### Things to know

- To apply the effect to another player's character, a GM must be connected: their client applies it for you.
- The critical-success bonus allows for master and legendary proficiency, but not yet for **Helpful Halfling** or **The Publican**.
- PF2e Macros has its own Aid macro. The two modules can be installed together.

## Feedback

Please report problems and suggestions as [GitHub issues](https://github.com/johncarney/pf2e-aid-macro-forge/issues). It helps to include your Foundry and PF2e versions, and any errors from the browser console (F12).

## Development

Prerequisites: Node.js >= 22, pnpm >= 10.

```sh
pnpm install
pnpm build
```

The build writes the installable module to `dist/` (`module.json`, `module.js`, language files, templates and compendium packs).

Compendium packs are kept as JSON in `packs/<pack-name>/` and compiled into `dist/packs/`. Stop Foundry before building them: Foundry keeps a world's packs open while it runs.

| Script             | Purpose                              |
| ------------------ | ------------------------------------ |
| `pnpm build`       | Production build into `dist/`        |
| `pnpm build:dev`   | Unminified development build         |
| `pnpm watch`       | Rebuild on change (development mode) |
| `pnpm build:packs` | Compile the compendium packs only    |
| `pnpm test`        | Run the unit tests with Vitest       |
| `pnpm test:watch`  | Re-run the unit tests on change      |
| `pnpm lint`        | Lint `src/` with ESLint              |
| `pnpm lint:fix`    | Lint and fix                         |
| `pnpm format`      | Check formatting with Prettier       |
| `pnpm format:fix`  | Format with Prettier                 |
| `pnpm typecheck`   | Type-check with TypeScript           |
| `pnpm clean`       | Remove `dist/`                       |

### Loading in Foundry

Symlink `dist/` into your Foundry data directory's `modules/` folder under the module's ID, then enable **PF2e Aid Macro Forge** in a PF2e world:

```sh
ln -s "$PWD/dist" /path/to/FoundryData/Data/modules/pf2e-aid-macro-forge
```

Run `pnpm watch` while developing; reload Foundry to pick up changes. `pnpm watch` does not rebuild the compendium packs: run `pnpm build:packs` after changing them, with Foundry stopped.

### Releasing

Push a version tag, such as `v0.2.0`. The release workflow checks, builds and packages the module, and publishes a GitHub release with `module.zip` and `module.json` attached. It sets the version in the release's manifest from the tag, so nothing needs bumping beforehand. To set the version locally, run `node scripts/set-version.mjs 0.2.0`.

## Acknowledgements

Inspired by the Aid macro in [PF2e Macros](https://github.com/reyzor1991/pf2e-macros) by reyzor1991.

## License

[MIT](LICENSE)
