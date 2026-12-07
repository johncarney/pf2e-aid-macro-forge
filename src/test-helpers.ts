/** Fixtures and Foundry stand-ins shared by the unit tests. */
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

export function actorWith(...skills: SkillStatistic[]): SkilledActor {
  const bySlug = Object.fromEntries(skills.map((skill) => [skill.slug, skill]));
  return { name: "Test Actor", skills: bySlug, getStatistic: (slug) => bySlug[slug] ?? null };
}

export const skill = (slug: string, label: string, lore?: boolean): SkillStatistic => ({ slug, label, lore });

/** The PF2e system's standard skills, deliberately not in label order. */
export const PF2E_CONFIG = {
  PF2E: {
    skills: {
      thievery: { label: "PF2E.Skill.Thievery" },
      arcana: { label: "PF2E.Skill.Arcana" },
      society: { label: "PF2E.Skill.Society" },
    },
  },
};

const TRANSLATIONS: Record<string, string> = {
  "PF2E.PerceptionLabel": "Perception",
  "PF2E.Skill.Thievery": "Thievery",
  "PF2E.Skill.Arcana": "Arcana",
  "PF2E.Skill.Society": "Society",
  "PF2E_AID_MACRO_FORGE.CreateAidMacro.MacroName": "Aid: {skill}",
  "PF2E_AID_MACRO_FORGE.CreateAidMacro.Created": 'Created macro "{name}".',
  "PF2E_AID_MACRO_FORGE.CreateAidMacro.Updated": 'Updated macro "{name}".',
};

/** A stand-in for `game.i18n` that knows the translations above and returns unknown keys unchanged. */
export const i18n = {
  lang: "en",
  localize: (key: string) => TRANSLATIONS[key] ?? key,
  format: (key: string, data: Record<string, string>) =>
    (TRANSLATIONS[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => data[name] ?? ""),
};
