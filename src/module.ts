import { APPLY_AID_EFFECT_QUERY, applyAidEffectQuery } from "./aid-effect.ts";
import { aid } from "./aid.ts";
import { MODULE_ID } from "./constants.ts";
import { createAidMacro } from "./create-aid-macro.ts";

const api = { aid, createAidMacro };

declare module "fvtt-types/configuration" {
  interface ModuleConfig {
    "pf2e-aid-macro-forge": { api: typeof api };
  }
}

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing module`);
  game.modules!.get(MODULE_ID)!.api = api;
  CONFIG.queries[APPLY_AID_EFFECT_QUERY] = applyAidEffectQuery;
});

Hooks.once("ready", () => {
  console.log(`${MODULE_ID} | Module ready`);
});
