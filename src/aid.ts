import { type AidTarget, applyAidEffect } from "./aid-effect.ts";
import {
  type ActionCheckResult,
  type DegreeOfSuccess,
  type ProficiencyRank,
  type SkilledActor,
  pf2eGame,
} from "./pf2e.ts";

/** The outcome of an Aid. */
export interface AidResult {
  /** The Aid check. */
  check: ActionCheckResult;
  /** The circumstance bonus, or penalty if negative, the Aid grants the ally. */
  bonus: number;
  /** Whether the Aid effect was applied to the ally. It is not for a failure, which has no effect. */
  applied: boolean;
}

/** Options for {@link aid}. */
export interface AidOptions {
  /** The ally being aided. Defaults to the actor of the user's targeted token, if exactly one is targeted. */
  target?: AidTarget | null;
  /**
   * The event that started the Aid, such as the click on a macro. The system reads its modifier keys: Shift reverses
   * the user's "show check dialogs" setting, and Ctrl or Cmd makes the roll blind.
   */
  event?: Event | null;
}

/**
 * Aid an ally: roll the given skill using the PF2e system's Aid action, and apply the Aid effect to the ally. Aid
 * macros call this.
 *
 * The system's action supplies the standard DC 15, the outcome notes in the chat card and the `action:aid` roll
 * options, and shows the usual roll dialog. If the actor lacks the skill, the system reports it.
 *
 * @param actor - The aiding actor. Macros pass their `actor`: the selected token's actor, or else the user's assigned
 *                character, or else `null`.
 * @param skill - The skill's slug, such as `"athletics"`, `"perception"` or `"warfare-lore"`.
 * @param options - See {@link AidOptions}.
 * @returns The check, the bonus it grants and whether the effect was applied, or `undefined` if there was no actor or
 *          target, or the check was not rolled.
 */
export async function aid(
  actor: SkilledActor | null | undefined,
  skill: string,
  { target = targetedActor(), event }: AidOptions = {},
): Promise<AidResult | undefined> {
  if (!actor) {
    ui.notifications!.warn(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoActor"));
    return undefined;
  }
  if (!target) {
    ui.notifications!.warn(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoTarget"));
    return undefined;
  }

  const action = pf2eGame().actions.get("aid");
  if (!action) {
    ui.notifications!.error(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoAidAction"));
    return undefined;
  }

  const [check] = await action.use({ actors: [actor], statistic: skill, event });
  if (!check) return undefined;

  const bonus = aidBonus(check.outcome, actor.getStatistic(skill)?.rank);
  return { check, bonus, applied: await applyAidEffect(target, bonus) };
}

/** The actor of the user's targeted token, if exactly one token is targeted. */
function targetedActor(): AidTarget | null {
  const targets = game.user?.targets;
  if (targets?.size !== 1) return null;
  const [token] = targets;
  return (token!.actor as AidTarget | null) ?? null;
}

/**
 * The bonus an Aid grants: -1 on a critical failure, 0 on a failure, +1 on a success, and +2 on a critical success,
 * or +3 if the aider is a master with the check, or +4 if legendary.
 *
 * @param outcome - The Aid check's degree of success. With none, there is no bonus.
 * @param rank - The aider's proficiency rank with the check. NPCs have none.
 */
export function aidBonus(
  outcome: DegreeOfSuccess | null | undefined,
  rank: ProficiencyRank | null | undefined,
): number {
  switch (outcome) {
    case "criticalFailure":
      return -1;
    case "success":
      return 1;
    case "criticalSuccess":
      return rank === 4 ? 4 : rank === 3 ? 3 : 2;
    default:
      return 0;
  }
}
