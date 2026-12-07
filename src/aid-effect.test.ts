import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
  AID_EFFECT_UUID,
  APPLY_AID_EFFECT_QUERY,
  type AidTarget,
  applyAidEffect,
  applyAidEffectQuery,
} from "./aid-effect.ts";
import { i18n } from "./test-helpers.ts";

/** The parts of PF2e's Aid effect that matter here. */
const CHOICE_SET = { key: "ChoiceSet", flag: "aidBonus", choices: [{ value: -1 }, { value: 1 }, { value: 2 }] };
const FLAT_MODIFIER = { key: "FlatModifier", selector: ["attack-roll", "skill-check"], type: "circumstance" };
const aidEffectSource = () => ({ name: "Effect: Aid", system: { rules: [{ ...CHOICE_SET }, { ...FLAT_MODIFIER }] } });

type TestTarget = AidTarget & {
  documentName: string;
  createEmbeddedDocuments: Mock<AidTarget["createEmbeddedDocuments"]>;
};

function targetActor(isOwner: boolean): TestTarget {
  return {
    uuid: "Actor.ally",
    name: "Ally",
    documentName: "Actor",
    isOwner,
    createEmbeddedDocuments: vi.fn<AidTarget["createEmbeddedDocuments"]>(),
  };
}

/** The bonus preselected in the Aid effect added to the target. */
function appliedBonus(target: TestTarget): unknown {
  const [effect] = target.createEmbeddedDocuments.mock.calls[0]![1] as {
    system: { rules: { selection?: unknown }[] };
  }[];
  return effect!.system.rules[0]!.selection;
}

let documents: Map<string, unknown>;
let query: ReturnType<typeof vi.fn>;
let warn: ReturnType<typeof vi.fn>;
let error: ReturnType<typeof vi.fn>;
let activeGM: { query: typeof query } | null;

beforeEach(() => {
  documents = new Map([[AID_EFFECT_UUID, { toObject: aidEffectSource }]]);
  query = vi.fn().mockResolvedValue(true);
  activeGM = { query };
  warn = vi.fn();
  error = vi.fn();
  vi.stubGlobal("game", {
    i18n,
    users: {
      get activeGM() {
        return activeGM;
      },
    },
  });
  vi.stubGlobal("ui", { notifications: { warn, error } });
  vi.stubGlobal("foundry", { utils: { fromUuid: async (uuid: string) => documents.get(uuid) ?? null } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("applyAidEffect", () => {
  it("adds the Aid effect, with its bonus preselected, to a target the user owns", async () => {
    const target = targetActor(true);

    expect(await applyAidEffect(target, 2)).toBe(true);

    expect(target.createEmbeddedDocuments).toHaveBeenCalledExactlyOnceWith("Item", [
      { name: "Effect: Aid", system: { rules: [{ ...CHOICE_SET, selection: 2 }, FLAT_MODIFIER] } },
    ]);
    expect(query).not.toHaveBeenCalled();
  });

  it.each([-1, 1, 3, 4])("applies a bonus of %i", async (bonus) => {
    const target = targetActor(true);

    expect(await applyAidEffect(target, bonus)).toBe(true);
    expect(appliedBonus(target)).toBe(bonus);
  });

  it("applies nothing for a bonus of 0", async () => {
    const target = targetActor(true);

    expect(await applyAidEffect(target, 0)).toBe(false);
    expect(target.createEmbeddedDocuments).not.toHaveBeenCalled();
  });

  it("asks the active GM to apply it to a target the user does not own", async () => {
    const target = targetActor(false);

    expect(await applyAidEffect(target, 1)).toBe(true);

    expect(query).toHaveBeenCalledExactlyOnceWith(APPLY_AID_EFFECT_QUERY, { target: "Actor.ally", bonus: 1 });
    expect(target.createEmbeddedDocuments).not.toHaveBeenCalled();
  });

  it("reports what the GM's client reports", async () => {
    query.mockResolvedValue(false);

    expect(await applyAidEffect(targetActor(false), 1)).toBe(false);
  });

  it("warns the user, and applies nothing, when it needs a GM and none is connected", async () => {
    activeGM = null;

    expect(await applyAidEffect(targetActor(false), 1)).toBe(false);
    expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoGM");
  });

  it("reports an error when the system has no Aid effect", async () => {
    documents.delete(AID_EFFECT_UUID);
    const target = targetActor(true);

    expect(await applyAidEffect(target, 1)).toBe(false);
    expect(error).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoAidEffect");
    expect(target.createEmbeddedDocuments).not.toHaveBeenCalled();
  });
});

describe("applyAidEffectQuery", () => {
  it("adds the Aid effect to the actor with the given UUID", async () => {
    const target = targetActor(true);
    documents.set(target.uuid, target);

    expect(await applyAidEffectQuery({ target: target.uuid, bonus: 3 })).toBe(true);
    expect(appliedBonus(target)).toBe(3);
  });

  it.each([0, 5, -2, 1.5])("applies nothing for an invalid bonus of %d", async (bonus) => {
    const target = targetActor(true);
    documents.set(target.uuid, target);

    expect(await applyAidEffectQuery({ target: target.uuid, bonus })).toBe(false);
    expect(target.createEmbeddedDocuments).not.toHaveBeenCalled();
  });

  it("applies nothing when the UUID is not an actor's", async () => {
    const item = { ...targetActor(true), uuid: "Item.thing", documentName: "Item" };
    documents.set(item.uuid, item);

    expect(await applyAidEffectQuery({ target: item.uuid, bonus: 1 })).toBe(false);
    expect(item.createEmbeddedDocuments).not.toHaveBeenCalled();
  });

  it("applies nothing when no document has the UUID", async () => {
    expect(await applyAidEffectQuery({ target: "Actor.missing", bonus: 1 })).toBe(false);
  });
});
