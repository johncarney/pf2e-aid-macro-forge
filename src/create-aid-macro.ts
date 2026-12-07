import { MODULE_ID } from "./constants.ts";
import { aidMacroIcon } from "./macro-icons.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";
import { type SkillChoices, skillChoices } from "./skills.ts";

const I18N = "PF2E_AID_MACRO_FORGE.CreateAidMacro";

/**
 * Ask which skill to create an Aid macro for, and create it. If the user already owns a macro with the Aid macro's
 * name, update its script and icon instead of creating a duplicate. Offers Perception and the given actor's skills, including
 * Lore skills, or Perception and the standard skills when there is no actor.
 *
 * The macro calls the module's `aid` function: see {@link macroCommand}.
 *
 * @returns The new or updated macro, or `undefined` if the dialog was cancelled or closed.
 */
export async function createAidMacro(actor?: SkilledActor | null): Promise<Macro.Implementation | undefined> {
  const choices = skillChoices(actor);
  const result = await foundry.applications.api.DialogV2.wait({
    id: `${MODULE_ID}-create-aid-macro`,
    window: { title: `${I18N}.Title` },
    content: dialogContent(choices),
    buttons: [
      {
        action: "create",
        label: `${I18N}.Create`,
        icon: "fa-solid fa-hand-holding-hand",
        default: true,
        callback: (_event, button) => ({
          skill: (button.form!.elements.namedItem("skill") as HTMLSelectElement).value,
        }),
      },
      { action: "cancel", label: `${I18N}.Cancel`, icon: "fa-solid fa-xmark" },
    ],
    rejectClose: false,
  });
  if (typeof result !== "object" || result === null) return undefined;

  const skill = [...choices.skills, ...choices.lores].find((choice) => choice.slug === result.skill);
  if (!skill) return undefined;

  const name = game.i18n!.format(`${I18N}.MacroName`, { skill: skill.label });
  const data = { type: "script" as const, img: aidMacroIcon(skill), command: macroCommand(skill.slug) };

  const existing = game.macros!.find((macro) => macro.name === name && macro.isOwner);
  if (existing) {
    await existing.update(data);
    ui.notifications!.info(game.i18n!.format(`${I18N}.Updated`, { name }));
    return existing;
  }

  const macro = await foundry.documents.Macro.implementation.create({ name, ...data });
  if (macro) ui.notifications!.info(game.i18n!.format(`${I18N}.Created`, { name: macro.name }));
  return macro;
}

/**
 * The script for an Aid macro: call the module's `aid` function with the macro's actor, the skill's slug and the event
 * that ran the macro.
 *
 * Foundry passes `event` to a macro run from a chat link. From the hotbar it does not, so `event` is the browser's
 * `window.event`: still the hotbar click, because the script reads it before anything is awaited.
 */
export function macroCommand(slug: string): string {
  return `game.modules.get(${JSON.stringify(MODULE_ID)}).api.aid(actor, ${JSON.stringify(slug)}, { event });`;
}

function dialogContent({ skills, lores }: SkillChoices): string {
  const { escapeHTML } = foundry.utils;
  const optionGroup = (label: string, groupSkills: SkillStatistic[]) => {
    if (groupSkills.length === 0) return "";
    const options = groupSkills
      .map((skill) => `<option value="${escapeHTML(skill.slug)}">${escapeHTML(skill.label)}</option>`)
      .join("");
    return `<optgroup label="${escapeHTML(game.i18n!.localize(label))}">${options}</optgroup>`;
  };

  return `
    <div class="form-group">
      <label for="${MODULE_ID}-skill">${game.i18n!.localize(`${I18N}.Skill`)}</label>
      <select id="${MODULE_ID}-skill" name="skill">
        ${optionGroup(`${I18N}.Skills`, skills)}
        ${optionGroup(`${I18N}.Lores`, lores)}
      </select>
    </div>`;
}
