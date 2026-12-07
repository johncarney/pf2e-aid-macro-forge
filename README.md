# PF2e Aid Macro Forge

A [Foundry VTT](https://foundryvtt.com/) module for the Pathfinder Second Edition (PF2e) system that streamlines the Aid action, providing macros and effects for preparing to Aid, rolling the Aid check, and applying the result to an ally's roll.

> **Status:** Placeholder. This project is in early setup and is not yet usable.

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

## Acknowledgements

Inspired by the Aid macro in [PF2e Macros](https://github.com/reyzor1991/pf2e-macros) by reyzor1991.

## License

[MIT](LICENSE)
