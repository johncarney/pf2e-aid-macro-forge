import { describe, expect, it } from "vitest";
import { aidMacroIcon, DEFAULT_ICON, LORE_ICON } from "./macro-icons.ts";
import { skill } from "./test-helpers.ts";

describe("aidMacroIcon", () => {
  it("gives a skill its own icon", () => {
    expect(aidMacroIcon(skill("thievery", "Thievery"))).toBe("icons/tools/hand/lockpicks-steel-grey.webp");
  });

  it("gives Perception its own icon", () => {
    expect(aidMacroIcon(skill("perception", "Perception"))).toBe("icons/magic/perception/eye-tendrils-web-purple.webp");
  });

  it("gives a Lore skill the Lore icon", () => {
    expect(aidMacroIcon(skill("warfare-lore", "Warfare Lore", true))).toBe(LORE_ICON);
  });

  it("gives any other skill the default icon", () => {
    expect(aidMacroIcon(skill("underwater-basket-weaving", "Underwater Basket Weaving"))).toBe(DEFAULT_ICON);
  });

  it.each([
    "acrobatics",
    "arcana",
    "athletics",
    "crafting",
    "deception",
    "diplomacy",
    "intimidation",
    "medicine",
    "nature",
    "occultism",
    "performance",
    "religion",
    "society",
    "stealth",
    "survival",
    "thievery",
  ])("gives the standard skill %s an icon of its own", (slug) => {
    expect(aidMacroIcon(skill(slug, slug))).not.toBe(DEFAULT_ICON);
  });
});
