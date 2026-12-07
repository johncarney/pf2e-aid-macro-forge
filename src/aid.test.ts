import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aid } from "./aid.ts";
import { actorWith, i18n, skill } from "./test-helpers.ts";

describe("aid", () => {
  const actor = actorWith(skill("athletics", "Athletics"));
  const result = { actor, outcome: "success", roll: { total: 17 } };

  let use: ReturnType<typeof vi.fn>;
  let actions: Map<string, { use: typeof use }>;
  let warn: ReturnType<typeof vi.fn>;
  let error: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    use = vi.fn().mockResolvedValue([result]);
    actions = new Map([["aid", { use }]]);
    warn = vi.fn();
    error = vi.fn();
    vi.stubGlobal("game", { i18n, pf2e: { actions } });
    vi.stubGlobal("ui", { notifications: { warn, error } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rolls the skill for the actor using the system's Aid action", async () => {
    await aid(actor, "athletics");

    expect(use).toHaveBeenCalledExactlyOnceWith({ actors: [actor], statistic: "athletics" });
  });

  it("returns the check's result", async () => {
    expect(await aid(actor, "athletics")).toBe(result);
  });

  it("returns nothing when the check is not rolled, such as when the roll dialog is cancelled", async () => {
    use.mockResolvedValue([]);

    expect(await aid(actor, "athletics")).toBeUndefined();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("warns the user, and rolls nothing, when the actor is %s", async (_, noActor) => {
    expect(await aid(noActor, "athletics")).toBeUndefined();

    expect(warn).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoActor");
    expect(use).not.toHaveBeenCalled();
  });

  it("reports an error when the system has no Aid action", async () => {
    actions.delete("aid");

    expect(await aid(actor, "athletics")).toBeUndefined();
    expect(error).toHaveBeenCalledExactlyOnceWith("PF2E_AID_MACRO_FORGE.Aid.NoAidAction");
  });
});
