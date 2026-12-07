import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAidMacro, macroCommand } from "./create-aid-macro.ts";
import type { SkilledActor } from "./pf2e.ts";
import { actorWith, i18n, PF2E_CONFIG, skill } from "./test-helpers.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createAidMacro", () => {
  // A stand-in for Foundry's escapeHTML, which is only available inside Foundry. The tests below show that skill
  // names reach the dialog only through this function; they do not test Foundry's own escaping.
  const escapeHTML = (value: string) =>
    value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

  let wait: ReturnType<typeof vi.fn>;
  let createMacro: ReturnType<typeof vi.fn>;
  let notify: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    wait = vi.fn().mockResolvedValue(null);
    createMacro = vi.fn(async (data: { name: string }) => ({ ...data }));
    notify = vi.fn();
    vi.stubGlobal("game", { i18n });
    vi.stubGlobal("ui", { notifications: { info: notify } });
    vi.stubGlobal("foundry", {
      utils: { escapeHTML },
      applications: { api: { DialogV2: { wait } } },
      documents: { Macro: { implementation: { create: createMacro } } },
    });
    vi.stubGlobal("CONFIG", PF2E_CONFIG);
  });

  /** Make the dialog behave as if the user chose the skill with this slug and pressed Create Macro. */
  function choose(slug: string) {
    wait.mockImplementation(
      async (config: { buttons: { action: string; callback?: (...args: unknown[]) => unknown }[] }) => {
        const create = config.buttons.find((button) => button.action === "create")!;
        const form = { elements: { namedItem: (name: string) => (name === "skill" ? { value: slug } : null) } };
        return create.callback!(new Event("submit"), { form });
      },
    );
  }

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

  it("creates a script macro for the chosen skill", async () => {
    choose("thievery");

    const macro = await createAidMacro(actorWith(skill("thievery", "Thievery"), skill("arcana", "Arcana")));

    expect(createMacro).toHaveBeenCalledExactlyOnceWith({
      name: "Aid: Thievery",
      type: "script",
      img: "icons/tools/hand/lockpicks-steel-grey.webp",
      command: macroCommand("thievery"),
    });
    expect(macro).toMatchObject({ name: "Aid: Thievery" });
  });

  it("creates a macro for a Lore skill", async () => {
    choose("warfare-lore");

    await createAidMacro(actorWith(skill("warfare-lore", "Warfare Lore", true)));

    expect(createMacro).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Aid: Warfare Lore",
        img: "icons/sundries/books/book-embossed-bound-brown.webp",
      }),
    );
  });

  it("creates a macro for Perception", async () => {
    choose("perception");

    await createAidMacro(null);

    expect(createMacro).toHaveBeenCalledWith(expect.objectContaining({ name: "Aid: Perception" }));
  });

  it("tells the user the macro was created", async () => {
    choose("arcana");

    await createAidMacro(null);

    expect(notify).toHaveBeenCalledExactlyOnceWith('Created macro "Aid: Arcana".');
  });

  it.each([
    ["is cancelled", "cancel"],
    ["is closed", null],
  ])("creates nothing when the dialog %s", async (_, result) => {
    wait.mockResolvedValue(result);

    expect(await createAidMacro(actorWith(skill("arcana", "Arcana")))).toBeUndefined();
    expect(createMacro).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it("does not report success when the macro is not created", async () => {
    choose("arcana");
    createMacro.mockResolvedValue(undefined);

    expect(await createAidMacro(null)).toBeUndefined();
    expect(notify).not.toHaveBeenCalled();
  });
});

describe("macroCommand", () => {
  /**
   * Run a macro command as Foundry would, with the given macro actor and event, and return the calls it makes to `aid`.
   */
  function run(command: string, actor: SkilledActor | null, event?: Event): unknown[][] {
    const aid = vi.fn();
    const modules = { get: (id: string) => (id === "pf2e-aid-macro-forge" ? { api: { aid } } : undefined) };
    new Function("game", "actor", "event", command)({ modules }, actor, event);
    return aid.mock.calls;
  }

  it("calls the module's aid function with the macro's actor, the skill's slug and the macro's event", () => {
    const actor = actorWith(skill("athletics", "Athletics"));
    const event = new Event("click");

    expect(run(macroCommand("athletics"), actor, event)).toEqual([[actor, "athletics", { event }]]);
  });

  it("passes on a null actor and a missing event", () => {
    expect(run(macroCommand("athletics"), null)).toEqual([[null, "athletics", { event: undefined }]]);
  });

  it("passes a slug containing quotes, backslashes and newlines exactly, without running any of it", () => {
    const slug = `evil"); alert("pwned"); ("\\ '\n lore`;

    expect(run(macroCommand(slug), null)).toEqual([[null, slug, { event: undefined }]]);
  });
});
