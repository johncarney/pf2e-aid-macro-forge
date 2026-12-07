import { MODULE_ID } from "./constants.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

const I18N = "PF2E_AID_MACRO_FORGE.CreateAidMacro";

/**
 * Ask which skill to create an Aid macro for. Offers the given actor's skills, including Lore skills, or the standard
 * skills when there is no actor.
 *
 * Creating the macro is not implemented yet: "Create Macro" only closes the dialog.
 */
export async function createAidMacro(actor?: SkilledActor | null): Promise<void> {
  await foundry.applications.api.DialogV2.wait({
    id: `${MODULE_ID}-create-aid-macro`,
    window: { title: `${I18N}.Title` },
    content: dialogContent(skillGroups(actor ? Object.values(actor.skills) : standardSkills())),
    buttons: [
      { action: "create", label: `${I18N}.Create`, icon: "fa-solid fa-hand-holding-hand", default: true },
      { action: "cancel", label: `${I18N}.Cancel`, icon: "fa-solid fa-xmark" },
    ],
    rejectClose: false,
  });
}

/** The PF2e system's standard skills, with localized labels. */
export function standardSkills(): SkillStatistic[] {
  return Object.entries(CONFIG.PF2E.skills).map(([slug, { label }]) => ({ slug, label: game.i18n!.localize(label) }));
}

/** Skills split into standard skills and Lore skills, each in label order. */
export function skillGroups(skills: SkillStatistic[]): { skills: SkillStatistic[]; lores: SkillStatistic[] } {
  const sorted = [...skills].sort((a, b) => a.label.localeCompare(b.label, game.i18n?.lang));
  return { skills: sorted.filter((skill) => !skill.lore), lores: sorted.filter((skill) => skill.lore) };
}

function dialogContent({ skills, lores }: ReturnType<typeof skillGroups>): string {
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
