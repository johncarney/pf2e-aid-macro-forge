import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SkillStatistic } from "./pf2e.ts";
import { skillChoices, standardSkills } from "./skills.ts";
import { actorWith, i18n, PF2E_CONFIG, skill } from "./test-helpers.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("skillChoices", () => {
  beforeEach(() => {
    vi.stubGlobal("game", { i18n });
    vi.stubGlobal("CONFIG", PF2E_CONFIG);
  });

  const labels = (choices: { skills: SkillStatistic[]; lores: SkillStatistic[] }) => ({
    skills: choices.skills.map((s) => s.label),
    lores: choices.lores.map((s) => s.label),
  });

  it("offers Perception, then the actor's standard skills in label order, then its Lore skills in label order", () => {
    const actor = actorWith(
      skill("warfare-lore", "Warfare Lore", true),
      skill("thievery", "Thievery", false),
      skill("academia-lore", "Academia Lore", true),
      skill("arcana", "Arcana", false),
      skill("medicine", "Medicine", false),
    );

    expect(labels(skillChoices(actor))).toEqual({
      skills: ["Perception", "Arcana", "Medicine", "Thievery"],
      lores: ["Academia Lore", "Warfare Lore"],
    });
  });

  it("offers Perception with the slug perception", () => {
    expect(skillChoices(actorWith()).skills[0]).toEqual({ slug: "perception", label: "Perception" });
  });

  it("treats a skill without a lore flag as a standard skill", () => {
    const actor = actorWith(skill("academia-lore", "Academia Lore", true), skill("thievery", "Thievery"));

    expect(labels(skillChoices(actor))).toEqual({ skills: ["Perception", "Thievery"], lores: ["Academia Lore"] });
  });

  it("offers only Perception as a standard skill when the actor has only Lore skills", () => {
    const actor = actorWith(skill("warfare-lore", "Warfare Lore", true), skill("academia-lore", "Academia Lore", true));

    expect(labels(skillChoices(actor))).toEqual({ skills: ["Perception"], lores: ["Academia Lore", "Warfare Lore"] });
  });

  it("offers only Perception when the actor has no skills", () => {
    expect(labels(skillChoices(actorWith()))).toEqual({ skills: ["Perception"], lores: [] });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("offers Perception, then the system's standard skills in label order, when the actor is %s", (_, actor) => {
    expect(labels(skillChoices(actor))).toEqual({ skills: ["Perception", "Arcana", "Society", "Thievery"], lores: [] });
  });
});

describe("standardSkills", () => {
  it("lists the system's standard skills with localized labels, in the system's order", () => {
    vi.stubGlobal("CONFIG", PF2E_CONFIG);
    vi.stubGlobal("game", { i18n: { localize: (key: string) => `localized ${key}` } });

    expect(standardSkills()).toEqual([
      { slug: "thievery", label: "localized PF2E.Skill.Thievery" },
      { slug: "arcana", label: "localized PF2E.Skill.Arcana" },
      { slug: "society", label: "localized PF2E.Skill.Society" },
    ]);
  });
});
