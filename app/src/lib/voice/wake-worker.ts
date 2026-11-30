/// <reference lib="webworker" />
/**
 * The wake-word detector, off the UI thread (phone and PC): frames (16 kHz int16, 100 ms) in, "wake" out.
 */
import { WakeDetector, type WakeModel } from "./heed";

/** The plugin's /wake-model also sends the config's tuning (wake_word.heed in Hermes' config.yaml). */
type ServedModel = WakeModel & { options?: { threshold?: number | null; consecutive_frames?: number; refractory_seconds?: number } };

let model: ServedModel | null = null;
let detector: WakeDetector | null = null;

type Source = { url: string; headers?: Record<string, string> };

function isModel(m: unknown): m is ServedModel {
  const x = m as Partial<WakeModel> | null;
  return Boolean(x && x.meta && x.weights && Array.isArray(x.sos) && Array.isArray(x.zi));
}

function build(m: ServedModel): WakeDetector {
  const o = m.options ?? {};
  return new WakeDetector(m, {
    threshold: typeof o.threshold === "number" ? o.threshold : undefined,
    consecutive: typeof o.consecutive_frames === "number" ? o.consecutive_frames : undefined,
    refractorySeconds: typeof o.refractory_seconds === "number" ? o.refractory_seconds : undefined,
  });
}

function use(m: ServedModel, source: "pc" | "bundled"): void {
  model = m;
  detector = build(m);
  self.postMessage({ type: "ready", source, threshold: detector.threshold });
}

type Message = { type: "init"; sources: Source[]; model?: unknown } | { type: "frame"; pcm: Int16Array } | { type: "reset" };

self.onmessage = async (event: MessageEvent<Message>) => {
  const msg = event.data;
  if (msg.type === "init") {
    // The PC's model first (the user's own trained one, if they made it), else the one bundled with the app.
    if (isModel(msg.model)) {
      use(msg.model, "pc");
      return;
    }
    let lastError = "no model";
    for (const source of msg.sources) {
      try {
        const res = await fetch(source.url, { headers: source.headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const m: unknown = await res.json();
        if (!isModel(m)) throw new Error("not a wake model");
        use(m, source.url.includes("/api/") ? "pc" : "bundled");
        return;
      } catch (err) {
        lastError = String(err);
      }
    }
    self.postMessage({ type: "error", message: lastError });
  } else if (msg.type === "reset") {
    // a fresh 1 s window: nothing heard before the pause counts toward the next detection
    detector = model ? build(model) : null;
  } else if (msg.type === "frame" && detector) {
    const chunk = Float32Array.from(msg.pcm, (v) => v / 32768);
    if (detector.step(chunk).triggered) self.postMessage({ type: "wake" });
  }
};
