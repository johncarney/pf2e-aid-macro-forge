import { MODULE_ID } from "./constants.ts";

/** The PF2e system's Aid effect, which asks for its bonus with a ChoiceSet unless one is preselected. */
export const AID_EFFECT_UUID = "Compendium.pf2e.other-effects.Item.AHMUpMbaVkZ5A1KX";

/** The query the GM's client answers to apply the Aid effect to an actor the aiding user does not own. */
export const APPLY_AID_EFFECT_QUERY = `${MODULE_ID}.applyAidEffect`;

/** The bonuses the Aid effect offers. A failure's bonus of 0 is not one of them: it has no effect. */
const AID_EFFECT_BONUSES: readonly number[] = [-1, 1, 2, 3, 4];

/** An actor that can receive the Aid effect. */
export interface AidTarget {
  uuid: string;
  name: string;
  isOwner: boolean;
  createEmbeddedDocuments(type: "Item", data: object[]): Promise<unknown>;
}

/** What the aiding user's client sends the GM's client. */
export interface ApplyAidEffectData {
  /** The UUID of the actor to apply the effect to. */
  target: string;
  bonus: number;
}

/**
 * Apply the Aid effect with the given bonus to the target: directly if the user owns the target, or else by asking the
 * active GM's client to do it.
 *
 * @returns Whether the effect was applied. It is not for a bonus of 0, or when the GM's client is needed but no GM is
 *          connected.
 */
export async function applyAidEffect(target: AidTarget, bonus: number): Promise<boolean> {
  if (!AID_EFFECT_BONUSES.includes(bonus)) return false;
  if (target.isOwner) return createAidEffect(target, bonus);

  const gm = game.users!.activeGM;
  if (!gm) {
    ui.notifications!.warn(game.i18n!.format("PF2E_AID_MACRO_FORGE.Aid.NoGM", { name: target.name }));
    return false;
  }

  const data: ApplyAidEffectData = { target: target.uuid, bonus };
  return gm.query(APPLY_AID_EFFECT_QUERY, data);
}

/**
 * Answer an {@link APPLY_AID_EFFECT_QUERY} on the GM's client. Only an Aid effect with a valid bonus can be applied, so
 * the query cannot be used to add anything else to an actor.
 */
export async function applyAidEffectQuery(data: ApplyAidEffectData): Promise<boolean> {
  if (!AID_EFFECT_BONUSES.includes(data.bonus)) return false;

  const target = (await foundry.utils.fromUuid(data.target)) as (AidTarget & { documentName?: string }) | null;
  if (target?.documentName !== "Actor") return false;

  return createAidEffect(target, data.bonus);
}

/** Add the Aid effect to the target, with its bonus preselected so that nobody is asked for it. */
async function createAidEffect(target: AidTarget, bonus: number): Promise<boolean> {
  const effect = (await foundry.utils.fromUuid(AID_EFFECT_UUID)) as { toObject(): AidEffectSource } | null;
  if (!effect) {
    ui.notifications!.error(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoAidEffect"));
    return false;
  }

  const source = effect.toObject();
  source.system.rules = source.system.rules.map((rule) =>
    rule.key === "ChoiceSet" ? { ...rule, selection: bonus } : rule,
  );
  await target.createEmbeddedDocuments("Item", [source]);
  return true;
}

interface AidEffectSource {
  system: { rules: { key: string; [property: string]: unknown }[] };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Foundry declares CONFIG.Queries in a global namespace.
  namespace CONFIG {
    interface Queries {
      "pf2e-aid-macro-forge.applyAidEffect": typeof applyAidEffectQuery;
    }
  }
}
