/**
 * The small part of the PF2e system's API that this module uses. There are no published type definitions for PF2e,
 * so these describe only the properties we read.
 */

/** A skill statistic, as found in `actor.skills`. */
export interface SkillStatistic {
  /** The skill's identifier, such as `"athletics"` or `"warfare-lore"`. */
  slug: string;
  /** The skill's display name, already localized. */
  label: string;
  /** Whether this is a Lore skill. */
  lore?: boolean;
}

/** A PF2e actor with skills. */
export interface SkilledActor {
  name: string;
  skills: Record<string, SkillStatistic>;
}

/** A standard skill's entry in `CONFIG.PF2E.skills`. */
export interface SkillConfig {
  /** The localization key of the skill's display name, such as `"PF2E.Skill.Acrobatics"`. */
  label: string;
}

declare global {
  interface CONFIG {
    PF2E: {
      /** The standard skills, keyed by slug. */
      skills: Record<string, SkillConfig>;
    };
  }
}
