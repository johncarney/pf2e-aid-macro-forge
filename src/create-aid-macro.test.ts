import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAidMacro, skillChoices, standardSkills } from "./create-aid-macro.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

function actorWith(...skills: SkillStatistic[]): SkilledActor {
  return { name: "Test Actor", skills: Object.fromEntries(skills.map((skill) => [skill.slug, skill])) };
}

const skill = (slug: string, label: string, lore?: boolean): SkillStatistic => ({ slug, label, lore });

/** The PF2e system's standard skills, deliberately not in label order. */
const PF2E_CONFIG = {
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
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("skillChoices", () => {
  beforeEach(() => {
    vi.stubGlobal("game", { i18n: { lang: "en", localize: (key: string) => TRANSLATIONS[key] ?? key } });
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

describe("createAidMacro", () => {
  // A stand-in for Foundry's escapeHTML, which is only available inside Foundry. The tests below show that skill
  // names reach the dialog only through this function; they do not test Foundry's own escaping.
  const escapeHTML = (value: string) =>
    value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

  let wait: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    wait = vi.fn().mockResolvedValue("create");
    vi.stubGlobal("game", { i18n: { lang: "en", localize: (key: string) => TRANSLATIONS[key] ?? key } });
    vi.stubGlobal("foundry", {
      utils: { escapeHTML },
      applications: { api: { DialogV2: { wait } } },
    });
    vi.stubGlobal("CONFIG", PF2E_CONFIG);
  });

  async function dialogContent(actor?: SkilledActor | null): Promise<string> {
    await createAidMacro(actor);
    expect(wait).toHaveBeenCalledOnce();
    return wait.mock.calls[0]![0].content;
  }

  /** The dialog's option groups, with the value and label of each option in them. */
  function optionGroups(content: string) {
    return [...content.matchAll(/<optgroup label="([^"]*)">(.*?)<\/optgroup>/gs)].map(([, label, body]) => ({
      label,
      options: [...body!.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map(([, value, text]) => [
        value,
        text,
      ]),
    }));
  }

  it("offers the skill choices in a Skills option group and a Lores option group", async () => {
    const content = await dialogContent(
      actorWith(skill("warfare-lore", "Warfare Lore", true), skill("thievery", "Thievery"), skill("arcana", "Arcana")),
    );

    expect(optionGroups(content)).toEqual([
      {
        label: "PF2E_AID_MACRO_FORGE.CreateAidMacro.Skills",
        options: [
          ["perception", "Perception"],
          ["arcana", "Arcana"],
          ["thievery", "Thievery"],
        ],
      },
      {
        label: "PF2E_AID_MACRO_FORGE.CreateAidMacro.Lores",
        options: [["warfare-lore", "Warfare Lore"]],
      },
    ]);
  });

  it("leaves out the Lores group when there are no Lore skills", async () => {
    const content = await dialogContent(null);

    expect(optionGroups(content).map((group) => group.label)).toEqual(["PF2E_AID_MACRO_FORGE.CreateAidMacro.Skills"]);
  });

  it("escapes HTML in skill labels, such as player-named Lore skills", async () => {
    const content = await dialogContent(actorWith(skill("evil-lore", `<img src=x onerror="alert(1)"> Lore`, true)));

    expect(content).not.toContain("<img");
    expect(content).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; Lore");
  });

  it("escapes HTML in skill slugs", async () => {
    const content = await dialogContent(actorWith(skill(`x"><script>alert(1)</script>`, "Odd Lore", true)));

    expect(content).not.toContain("<script>");
    expect(content).toContain(`value="x&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"`);
  });
});
