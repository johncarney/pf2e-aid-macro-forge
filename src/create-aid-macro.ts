import { MODULE_ID } from "./constants.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

const I18N = "PF2E_AID_MACRO_FORGE.CreateAidMacro";

/**
 * Ask which skill to create an Aid macro for. Offers Perception and the given actor's skills, including Lore skills,
 * or Perception and the standard skills when there is no actor.
 *
 * Creating the macro is not implemented yet: "Create Macro" only closes the dialog.
 */
export async function createAidMacro(actor?: SkilledActor | null): Promise<void> {
  await foundry.applications.api.DialogV2.wait({
    id: `${MODULE_ID}-create-aid-macro`,
    window: { title: `${I18N}.Title` },
    content: dialogContent(skillChoices(actor)),
    buttons: [
      { action: "create", label: `${I18N}.Create`, icon: "fa-solid fa-hand-holding-hand", default: true },
      { action: "cancel", label: `${I18N}.Cancel`, icon: "fa-solid fa-xmark" },
    ],
    rejectClose: false,
  });
}

/** The choices offered in the dialog. */
export interface SkillChoices {
  /** Perception, then the standard skills in label order. */
  skills: SkillStatistic[];
  /** Lore skills, in label order. */
  lores: SkillStatistic[];
}

/** The skill choices for the given actor, or the standard skills when there is no actor. */
export function skillChoices(actor?: SkilledActor | null): SkillChoices {
  const available = actor ? Object.values(actor.skills) : standardSkills();
  const byLabel = (a: SkillStatistic, b: SkillStatistic) => a.label.localeCompare(b.label, game.i18n?.lang);

  return {
    skills: [perception(), ...available.filter((skill) => !skill.lore).sort(byLabel)],
    lores: available.filter((skill) => skill.lore).sort(byLabel),
  };
}

/** The PF2e system's standard skills, with localized labels, in the system's order. */
export function standardSkills(): SkillStatistic[] {
  return Object.entries(CONFIG.PF2E.skills).map(([slug, { label }]) => ({ slug, label: game.i18n!.localize(label) }));
}

/** Perception, which can be used to Aid but is not one of an actor's skills in PF2e. */
function perception(): SkillStatistic {
  return { slug: "perception", label: game.i18n!.localize("PF2E.PerceptionLabel") };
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
