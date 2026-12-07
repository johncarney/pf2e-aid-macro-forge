/**
 * The small part of the PF2e system's API that this module uses. There are no published type definitions for PF2e,
 * so these describe only the properties we read.
 */

/** A PF2e proficiency rank: 0 untrained, 1 trained, 2 expert, 3 master, 4 legendary. */
export type ProficiencyRank = 0 | 1 | 2 | 3 | 4;

/** A skill statistic, as found in `actor.skills`. */
export interface SkillStatistic {
  /** The skill's identifier, such as `"athletics"` or `"warfare-lore"`. */
  slug: string;
  /** The skill's display name, already localized. */
  label: string;
  /** Whether this is a Lore skill. */
  lore?: boolean;
  /** The proficiency rank. NPCs have none. */
  rank?: ProficiencyRank | null;
}

/** A PF2e actor with skills. */
export interface SkilledActor {
  name: string;
  skills: Record<string, SkillStatistic>;
  /** Any of the actor's statistics, such as a skill or `"perception"`. NPCs have no proficiency rank. */
  getStatistic(slug: string): Pick<SkillStatistic, "rank"> | null;
}

/** A check's degree of success. */
export type DegreeOfSuccess = "criticalFailure" | "failure" | "success" | "criticalSuccess";

/** The result of using a PF2e action that makes a check, for one actor. */
export interface ActionCheckResult {
  actor: SkilledActor;
  /** The check's chat message, if one was created. */
  message?: ChatMessage.Implementation;
  /** The degree of success, if there was a DC to compare against. */
  outcome?: DegreeOfSuccess | null;
  roll: Roll;
}

/** A PF2e action that makes a check, such as `game.pf2e.actions.get("aid")`. */
export interface CheckAction {
  /** The action's DC, if it has a standard one, such as Aid's DC 15. */
  difficultyClass?: { value: number } | null;
  use(options: {
    actors: SkilledActor[];
    /** The slug of the statistic to roll, such as `"athletics"` or `"perception"`. */
    statistic: string;
    /** The event that started the action, whose modifier keys control the roll dialog and roll mode. */
    event?: Event | null;
    /** The DC to roll against, in place of the action's own. */
    difficultyClass?: number;
  }): Promise<ActionCheckResult[]>;
}

/** The part of `game.pf2e` this module uses. */
export interface PF2eGame {
  /** The system's actions, keyed by slug. */
  actions: { get(slug: string): CheckAction | undefined };
}

/** `game.pf2e`, which Foundry's type definitions know nothing about. */
export function pf2eGame(): PF2eGame {
  return (game as unknown as { pf2e: PF2eGame }).pf2e;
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
