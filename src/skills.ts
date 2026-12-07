import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

/** The skills an actor can Aid with, grouped as the Create Aid Macro dialog offers them. */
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
