import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAidMacro, sortedSkills } from "./create-aid-macro.ts";
import type { SkillStatistic, SkilledActor } from "./pf2e.ts";

function actorWith(...skills: SkillStatistic[]): SkilledActor {
  return { name: "Test Actor", skills: Object.fromEntries(skills.map((skill) => [skill.slug, skill])) };
}

const skill = (slug: string, label: string, lore?: boolean): SkillStatistic => ({ slug, label, lore });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sortedSkills", () => {
  beforeEach(() => {
    vi.stubGlobal("game", { i18n: { lang: "en" } });
  });

  const labels = (actor: SkilledActor) => sortedSkills(actor).map((s) => s.label);

  it("sorts skills alphabetically by label", () => {
    const actor = actorWith(
      skill("thievery", "Thievery"),
      skill("acrobatics", "Acrobatics"),
      skill("medicine", "Medicine"),
    );

    expect(labels(actor)).toEqual(["Acrobatics", "Medicine", "Thievery"]);
  });

  it("puts standard skills before Lore skills, each group alphabetical", () => {
    const actor = actorWith(
      skill("warfare-lore", "Warfare Lore", true),
      skill("thievery", "Thievery", false),
      skill("academia-lore", "Academia Lore", true),
      skill("arcana", "Arcana", false),
    );

    expect(labels(actor)).toEqual(["Arcana", "Thievery", "Academia Lore", "Warfare Lore"]);
  });

  it("treats a skill without a lore flag as a standard skill", () => {
    const actor = actorWith(skill("academia-lore", "Academia Lore", true), skill("thievery", "Thievery"));

    expect(labels(actor)).toEqual(["Thievery", "Academia Lore"]);
  });

  it("handles an actor with only Lore skills", () => {
    const actor = actorWith(skill("warfare-lore", "Warfare Lore", true), skill("academia-lore", "Academia Lore", true));

    expect(labels(actor)).toEqual(["Academia Lore", "Warfare Lore"]);
  });

  it("returns an empty list for an actor with no skills", () => {
    expect(sortedSkills(actorWith())).toEqual([]);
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

  it("offers each skill as an option, in sorted order", async () => {
    const content = await dialogContent(
      actorWith(skill("warfare-lore", "Warfare Lore", true), skill("thievery", "Thievery"), skill("arcana", "Arcana")),
    );

    const options = [...content.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map(([, value, label]) => ({
      value,
      label,
    }));
    expect(options).toEqual([
      { value: "arcana", label: "Arcana" },
      { value: "thievery", label: "Thievery" },
      { value: "warfare-lore", label: "Warfare Lore" },
    ]);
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
