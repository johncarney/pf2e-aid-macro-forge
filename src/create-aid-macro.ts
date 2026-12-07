import { MODULE_ID } from "./constants.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

const I18N = "PF2E_AID_MACRO_FORGE.CreateAidMacro";

/**
 * Ask which skill to create an Aid macro for, for the given actor.
 *
 * Creating the macro is not implemented yet: "Create Macro" only closes the dialog.
 */
export async function createAidMacro(actor: SkilledActor): Promise<void> {
  await foundry.applications.api.DialogV2.wait({
    id: `${MODULE_ID}-create-aid-macro`,
    window: { title: `${I18N}.Title` },
    content: dialogContent(sortedSkills(actor)),
    buttons: [
      { action: "create", label: `${I18N}.Create`, icon: "fa-solid fa-hand-holding-hand", default: true },
      { action: "cancel", label: `${I18N}.Cancel`, icon: "fa-solid fa-xmark" },
    ],
    rejectClose: false,
  });
}

/** The actor's skills: standard skills first, then Lore skills, each group in label order. */
export function sortedSkills(actor: SkilledActor): SkillStatistic[] {
  return Object.values(actor.skills).sort(
    (a, b) => Number(!!a.lore) - Number(!!b.lore) || a.label.localeCompare(b.label, game.i18n?.lang),
  );
}

function dialogContent(skills: SkillStatistic[]): string {
  const { escapeHTML } = foundry.utils;
  const options = skills
    .map((skill) => `<option value="${escapeHTML(skill.slug)}">${escapeHTML(skill.label)}</option>`)
    .join("");

  return `
    <div class="form-group">
      <label for="${MODULE_ID}-skill">${game.i18n!.localize(`${I18N}.Skill`)}</label>
      <select id="${MODULE_ID}-skill" name="skill">${options}</select>
    </div>`;
}
