import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAidMacro, skillGroups } from "./create-aid-macro.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

function actorWith(...skills: SkillStatistic[]): SkilledActor {
  return { name: "Test Actor", skills: Object.fromEntries(skills.map((skill) => [skill.slug, skill])) };
}

const skill = (slug: string, label: string, lore?: boolean): SkillStatistic => ({ slug, label, lore });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("skillGroups", () => {
  beforeEach(() => {
    vi.stubGlobal("game", { i18n: { lang: "en" } });
  });

  const labels = (actor: SkilledActor) => {
    const { skills, lores } = skillGroups(actor);
    return { skills: skills.map((s) => s.label), lores: lores.map((s) => s.label) };
  };

  it("splits standard skills from Lore skills, each group in label order", () => {
    const actor = actorWith(
      skill("warfare-lore", "Warfare Lore", true),
      skill("thievery", "Thievery", false),
      skill("academia-lore", "Academia Lore", true),
      skill("arcana", "Arcana", false),
      skill("medicine", "Medicine", false),
    );

    expect(labels(actor)).toEqual({
      skills: ["Arcana", "Medicine", "Thievery"],
      lores: ["Academia Lore", "Warfare Lore"],
    });
  });

  it("treats a skill without a lore flag as a standard skill", () => {
    const actor = actorWith(skill("academia-lore", "Academia Lore", true), skill("thievery", "Thievery"));

    expect(labels(actor)).toEqual({ skills: ["Thievery"], lores: ["Academia Lore"] });
  });

  it("handles an actor with only Lore skills", () => {
    const actor = actorWith(skill("warfare-lore", "Warfare Lore", true), skill("academia-lore", "Academia Lore", true));

    expect(labels(actor)).toEqual({ skills: [], lores: ["Academia Lore", "Warfare Lore"] });
  });

  it("returns empty groups for an actor with no skills", () => {
    expect(skillGroups(actorWith())).toEqual({ skills: [], lores: [] });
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
    vi.stubGlobal("game", { i18n: { lang: "en", localize: (key: string) => key } });
    vi.stubGlobal("foundry", {
      utils: { escapeHTML },
      applications: { api: { DialogV2: { wait } } },
    });
  });

  async function dialogContent(actor: SkilledActor): Promise<string> {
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

  it("offers standard skills and Lore skills in separate option groups", async () => {
    const content = await dialogContent(
      actorWith(
        skill("warfare-lore", "Warfare Lore", true),
        skill("thievery", "Thievery"),
        skill("arcana", "Arcana"),
        skill("academia-lore", "Academia Lore", true),
      ),
    );

    expect(optionGroups(content)).toEqual([
      {
        label: "PF2E_AID_MACRO_FORGE.CreateAidMacro.Skills",
        options: [
          ["arcana", "Arcana"],
          ["thievery", "Thievery"],
        ],
      },
      {
        label: "PF2E_AID_MACRO_FORGE.CreateAidMacro.Lores",
        options: [
          ["academia-lore", "Academia Lore"],
          ["warfare-lore", "Warfare Lore"],
        ],
      },
    ]);
  });

  it("leaves out the Lores group when the actor has no Lore skills", async () => {
    const content = await dialogContent(actorWith(skill("arcana", "Arcana")));

    expect(optionGroups(content).map((group) => group.label)).toEqual(["PF2E_AID_MACRO_FORGE.CreateAidMacro.Skills"]);
  });

  it("leaves out the Skills group when the actor has only Lore skills", async () => {
    const content = await dialogContent(actorWith(skill("warfare-lore", "Warfare Lore", true)));

    expect(optionGroups(content).map((group) => group.label)).toEqual(["PF2E_AID_MACRO_FORGE.CreateAidMacro.Lores"]);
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
