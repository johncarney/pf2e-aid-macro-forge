import { type ActionCheckResult, type SkilledActor, pf2eGame } from "./pf2e.ts";

/**
 * Aid an ally: roll the given skill using the PF2e system's Aid action. Aid macros call this.
 *
 * The system's action supplies the standard DC 15, the outcome notes in the chat card and the `action:aid` roll
 * options, and shows the usual roll dialog. If the actor lacks the skill, the system reports it.
 *
 * @param actor - The aiding actor. Macros pass their `actor`: the selected token's actor, or else the user's assigned
 *                character, or else `null`.
 * @param skill - The skill's slug, such as `"athletics"`, `"perception"` or `"warfare-lore"`.
 * @returns The check's result, or `undefined` if there was no actor or the check was not rolled.
 */
export async function aid(
  actor: SkilledActor | null | undefined,
  skill: string,
): Promise<ActionCheckResult | undefined> {
  if (!actor) {
    ui.notifications!.warn(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoActor"));
    return undefined;
  }

  const action = pf2eGame().actions.get("aid");
  if (!action) {
    ui.notifications!.error(game.i18n!.localize("PF2E_AID_MACRO_FORGE.Aid.NoAidAction"));
    return undefined;
  }

  const [result] = await action.use({ actors: [actor], statistic: skill });
  return result;
}
