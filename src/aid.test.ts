import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyAidEffect } from "./aid-effect.ts";
import { aid, aidBonus } from "./aid.ts";
import type { DegreeOfSuccess, ProficiencyRank } from "./pf2e.ts";
import { actorWith, i18n, skill } from "./test-helpers.ts";

vi.mock("./aid-effect.ts", () => ({ applyAidEffect: vi.fn() }));

describe("aid", () => {
  const actor = actorWith({ ...skill("athletics", "Athletics"), rank: 3 });
  const ally = { uuid: "Actor.ally", name: "Ally", isOwner: true, createEmbeddedDocuments: vi.fn() };
  const check = (outcome: DegreeOfSuccess) => ({ actor, outcome, roll: { total: 17 } });

  let use: ReturnType<typeof vi.fn>;
  let actions: Map<string, { use: typeof use; difficultyClass?: { value: number } }>;
  let wait: ReturnType<typeof vi.fn>;
  let targets: Set<{ actor: unknown }>;
  let warn: ReturnType<typeof vi.fn>;
  let error: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    use = vi.fn().mockResolvedValue([check("success")]);
    actions = new Map([["aid", { use, difficultyClass: { value: 15 } }]]);
    wait = vi.fn();
    enterDC(15);
    targets = new Set([{ actor: ally }]);
    warn = vi.fn();
    error = vi.fn();
    vi.stubGlobal("game", { i18n, pf2e: { actions }, user: { targets } });
    vi.stubGlobal("ui", { notifications: { warn, error } });
    vi.stubGlobal("foundry", { applications: { api: { DialogV2: { wait } } } });
    vi.mocked(applyAidEffect).mockReset().mockResolvedValue(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Make the DC dialog behave as if the user entered this value and pressed Aid. */
  function enterDC(valueAsNumber: number) {
    wait.mockImplementation(
      async (config: { buttons: { action: string; callback?: (...args: unknown[]) => unknown }[] }) => {
        const aidButton = config.buttons.find((button) => button.action === "aid")!;
        const form = { elements: { namedItem: (name: string) => (name === "dc" ? { valueAsNumber } : null) } };
        return aidButton.callback!(new Event("submit"), { form });
      },
    );
  }

  /** The DC the dialog offered. */
  const offeredDC = () => /name="dc"[^>]*value="([^"]*)"/.exec(wait.mock.calls[0]![0].content)?.[1];

  it("rolls the skill for the actor using the system's Aid action", async () => {
    await aid(actor, "athletics", { target: ally });

    expect(use).toHaveBeenCalledExactlyOnceWith({
      actors: [actor],
      statistic: "athletics",
      event: undefined,
      difficultyClass: 15,
    });
  });

  it("passes the event that started the Aid to the system's Aid action", async () => {
    const event = new Event("click");

    await aid(actor, "athletics", { target: ally, event });

    expect(use).toHaveBeenCalledWith(expect.objectContaining({ event }));
  });

  describe("DC dialog", () => {
    it("offers the system's Aid DC", async () => {
      actions.get("aid")!.difficultyClass = { value: 17 };

      await aid(actor, "athletics", { target: ally });

      expect(offeredDC()).toBe("17");
    });

    it("offers DC 15 when the system's Aid action has no DC", async () => {
      delete actions.get("aid")!.difficultyClass;

      await aid(actor, "athletics", { target: ally });

      expect(offeredDC()).toBe("15");
    });

    it("rolls against the DC the user enters", async () => {
      enterDC(20);

      await aid(actor, "athletics", { target: ally });

      expect(use).toHaveBeenCalledWith(expect.objectContaining({ difficultyClass: 20 }));
    });

    it("rounds a fractional DC", async () => {
      enterDC(18.6);

      await aid(actor, "athletics", { target: ally });

      expect(use).toHaveBeenCalledWith(expect.objectContaining({ difficultyClass: 19 }));
    });

    it("uses the offered DC when the field is left empty", async () => {
      enterDC(NaN);

      await aid(actor, "athletics", { target: ally });

      expect(use).toHaveBeenCalledWith(expect.objectContaining({ difficultyClass: 15 }));
    });

    it.each([
      ["cancelled", "cancel"],
      ["closed", null],
    ])("rolls nothing, and applies nothing, when the dialog is %s", async (_, result) => {
      wait.mockReset().mockResolvedValue(result);

      expect(await aid(actor, "athletics", { target: ally })).toBeUndefined();

      expect(use).not.toHaveBeenCalled();
      expect(applyAidEffect).not.toHaveBeenCalled();
    });

    it("is not shown when there is no actor or no target", async () => {
      await aid(null, "athletics", { target: ally });
      await aid(actor, "athletics", { target: null });

      expect(wait).not.toHaveBeenCalled();
    });
  });

  it("applies the Aid effect, with the bonus the check grants, to the target", async () => {
    use.mockResolvedValue([check("criticalSuccess")]);

    await aid(actor, "athletics", { target: ally });

    expect(applyAidEffect).toHaveBeenCalledExactlyOnceWith(ally, 3);
  });

  it("returns the check, the bonus it grants and whether the effect was applied", async () => {
    const success = check("success");
    use.mockResolvedValue([success]);
    vi.mocked(applyAidEffect).mockResolvedValue(false);

    expect(await aid(actor, "athletics", { target: ally })).toEqual({ check: success, bonus: 1, applied: false });
  });

  it("aids the actor of the user's targeted token by default", async () => {
    await aid(actor, "athletics", { event: new Event("click") });

    expect(applyAidEffect).toHaveBeenCalledExactlyOnceWith(ally, 1);
  });

  it("returns nothing, and applies nothing, when the check is not rolled", async () => {
    use.mockResolvedValue([]);

    expect(await aid(actor, "athletics", { target: ally })).toBeUndefined();
    expect(applyAidEffect).not.toHaveBeenCalled();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("warns the user, and rolls nothing, when the actor is %s", async (_, noActor) => {
    expect(await aid(noActor, "athletics", { target: ally })).toBeUndefined();

    expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoActor");
    expect(use).not.toHaveBeenCalled();
  });

  describe("without a target", () => {
    it("warns the user, and rolls nothing, when the target is null", async () => {
      expect(await aid(actor, "athletics", { target: null })).toBeUndefined();

      expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoTarget");
      expect(use).not.toHaveBeenCalled();
      expect(applyAidEffect).not.toHaveBeenCalled();
    });

    it("warns the user, and rolls nothing, when the target is undefined and no token is targeted", async () => {
      targets.clear();

      expect(await aid(actor, "athletics", { target: undefined })).toBeUndefined();

      expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoTarget");
      expect(use).not.toHaveBeenCalled();
    });

    it("warns the user, and rolls nothing, when more than one token is targeted", async () => {
      targets.add({ actor: { ...ally, uuid: "Actor.other" } });

      expect(await aid(actor, "athletics")).toBeUndefined();

      expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoTarget");
      expect(use).not.toHaveBeenCalled();
    });

    it("warns the user, and rolls nothing, when the targeted token has no actor", async () => {
      targets.clear();
      targets.add({ actor: null });

      expect(await aid(actor, "athletics")).toBeUndefined();

      expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoTarget");
    });
  });

  it("reports an error when the system has no Aid action", async () => {
    actions.delete("aid");

    expect(await aid(actor, "athletics", { target: ally })).toBeUndefined();
    expect(error).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoAidAction");
  });
});

describe("aidBonus", () => {
  it.each<[DegreeOfSuccess, ProficiencyRank | null, number]>([
    ["criticalFailure", 4, -1],
    ["failure", 4, 0],
    ["success", 4, 1],
    ["criticalSuccess", null, 2],
    ["criticalSuccess", 0, 2],
    ["criticalSuccess", 1, 2],
    ["criticalSuccess", 2, 2],
    ["criticalSuccess", 3, 3],
    ["criticalSuccess", 4, 4],
  ])("gives %s at rank %s a bonus of %i", (outcome, rank, bonus) => {
    expect(aidBonus(outcome, rank)).toBe(bonus);
  });

  it.each([null, undefined])("gives no bonus when the check had no degree of success (%s)", (outcome) => {
    expect(aidBonus(outcome, 4)).toBe(0);
  });
});
