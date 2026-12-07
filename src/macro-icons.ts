import type { SkillStatistic } from "./pf2e.ts";

/** Icons for Aid macros, by skill slug. All are core Foundry icons. */
const SKILL_ICONS: Readonly<Record<string, string>> = {
  perception: "icons/magic/perception/eye-tendrils-web-purple.webp",
  acrobatics: "icons/creatures/mammals/deer-movement-leap-green.webp",
  arcana: "icons/magic/symbols/star-yellow.webp",
  athletics: "icons/magic/control/buff-strength-muscle-damage.webp",
  crafting: "icons/skills/trades/smithing-anvil-silver-red.webp",
  deception: "icons/magic/control/mouth-smile-deception-purple.webp",
  diplomacy: "icons/skills/social/handshake.webp",
  intimidation: "icons/skills/melee/unarmed-punch-fist-white.webp",
  medicine: "icons/skills/wounds/injury-stitched-flesh-red.webp",
  nature: "icons/magic/nature/tree-roots-glow-yellow.webp",
  occultism: "icons/magic/symbols/rune-sigil-black-pink.webp",
  performance: "icons/skills/trades/music-singing-voice-blue.webp",
  religion: "icons/magic/holy/saint-glass-portrait-halo.webp",
  society: "icons/skills/social/diplomacy-unity-alliance.webp",
  stealth: "icons/magic/perception/silhouette-stealth-shadow.webp",
  survival: "icons/tools/navigation/map-chart-tan.webp",
  thievery: "icons/tools/hand/lockpicks-steel-grey.webp",
};

/** The icon for an Aid macro for a Lore skill. */
export const LORE_ICON = "icons/sundries/books/book-embossed-bound-brown.webp";

/** The icon for an Aid macro for any other skill. */
export const DEFAULT_ICON = "icons/skills/social/diplomacy-handshake-blue.webp";

/** The icon for an Aid macro for the given skill: the skill's own, or else the Lore icon, or else the default. */
export function aidMacroIcon(skill: SkillStatistic): string {
  return SKILL_ICONS[skill.slug] ?? (skill.lore ? LORE_ICON : DEFAULT_ICON);
}
