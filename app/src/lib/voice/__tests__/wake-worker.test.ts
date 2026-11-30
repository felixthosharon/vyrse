import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const model = JSON.parse(readFileSync(new URL("../../../../public/wake/vyrse.json", import.meta.url), "utf8")) as Record<string, unknown>;

describe("wake worker (PC and phone)", () => {
  it("uses a model handed over by VYRSE, with the PC config's tuning, without fetching", async () => {
    const posted: { type: string; source?: string; threshold?: number }[] = [];
    const scope = {
      postMessage: (m: (typeof posted)[number]) => posted.push(m),
      onmessage: null as null | ((e: { data: unknown }) => Promise<void>),
    };
    (globalThis as unknown as { self: typeof scope }).self = scope;
    await import("../wake-worker");
    await scope.onmessage!({ data: { type: "init", sources: [{ url: "http://nowhere.invalid/x" }], model: { ...model, options: { threshold: 0.93 } } } });
    expect(posted).toEqual([{ type: "ready", source: "pc", threshold: 0.93 }]);

    // a malformed hand-over falls through to the sources (here: one that fails)
    posted.length = 0;
    await scope.onmessage!({ data: { type: "init", sources: [], model: { nope: true } } });
    expect(posted).toEqual([{ type: "error", message: "no model" }]);

    // silence never wakes it
    for (let i = 0; i < 20; i++) await scope.onmessage!({ data: { type: "frame", pcm: new Int16Array(1600) } });
    expect(posted.some((m) => m.type === "wake")).toBe(false);
  });
});
