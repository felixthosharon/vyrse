/**
 * Listening for the wake word inside VYRSE (lib/voice/heed.ts in a worker) instead of in Hermes; everything
 * else (speech recognition, speech) still goes to Hermes as usual.
 *
 * - Phone: the mic never streams over the Wi-Fi just to listen.
 * - PC (2026-12-01): the mic used to go to Hermes as 10 JSON messages a second, and Hermes ran the detector
 *   in Python: about 14% of a core all the time, more than VYRSE's own window. The same detector in a worker
 *   costs about 5% and nothing crosses to Hermes until "VYRSE" is heard.
 *
 * Both use the PC's installed model (the user's own trained one, if they made it) with the config's tuning,
 * and fall back to the model bundled with the app. A stop (wake word off, mic released, "Teach it my voice"
 * finished) makes the next start fetch the model again, so a newly trained one is picked up.
 */
import type { VoiceBackend } from "@/services";
import { loadPairing } from "@/services/phone";

type Source = { url: string; headers?: Record<string, string> };

export interface LocalWakeOptions {
  /** fetch the PC's model through VYRSE's own Hermes connection (the PC); without it, the phone's pairing */
  loadModel?: () => Promise<unknown>;
  /** for messages: "phone" or "PC" */
  where?: string;
}

export function withLocalWake(backend: VoiceBackend, options: LocalWakeOptions = {}): VoiceBackend {
  const where = options.where ?? "phone";
  let worker: Worker | null = null;
  let ready: Promise<boolean> | null = null;
  /** load the model again on the next start (after a stop, or when the PC's model couldn't be had) */
  let stale = false;
  let listening = false;
  const listeners = new Set<() => void>();

  const sources = (): Source[] => {
    const pairing = options.loadModel ? null : loadPairing();
    return [
      ...(pairing ? [{ url: `${pairing.base}/api/plugins/vyrse/wake-model`, headers: { "X-Hermes-Session-Token": pairing.token } }] : []),
      { url: new URL("./wake/vyrse.json", document.baseURI).href },
    ];
  };

  const load = (): Promise<boolean> => {
    worker ??= new Worker(new URL("./wake-worker.ts", import.meta.url), { type: "module" });
    const w = worker;
    return new Promise((resolve) => {
      w.onmessage = (e: MessageEvent<{ type: string; message?: string; source?: string; threshold?: number }>) => {
        if (e.data.type === "ready") {
          console.info(`[vyrse:voice] wake word: listening on this ${where}, model from ${e.data.source} (threshold ${e.data.threshold})`);
          if (e.data.source !== "pc") stale = true; // try for the PC's (maybe trained) model again next time
          resolve(true);
        } else if (e.data.type === "error") {
          console.warn(`[vyrse] wake word unavailable on this ${where}:`, e.data.message);
          resolve(false);
        } else if (e.data.type === "wake" && listening) {
          console.info("[vyrse:voice] wake word heard");
          listeners.forEach((l) => l());
        }
      };
      w.onerror = () => resolve(false);
      void (async () => {
        let model: unknown = null;
        if (options.loadModel) {
          try {
            model = await options.loadModel();
          } catch (err) {
            console.warn("[vyrse:wake] the PC's wake model isn't available, using the bundled one:", err);
          }
        }
        w.postMessage({ type: "init", sources: sources(), model });
      })();
    });
  };

  const start = (): Promise<boolean> => {
    if (ready && !stale) return ready;
    stale = false;
    ready = load();
    return ready;
  };

  // Everything else (transcribe, speak, warm, micTest) must keep working: those are methods on the
  // backend's class, which a `{ ...backend }` copy silently drops, so the wake overrides sit on an object
  // whose prototype is the backend itself.
  const wrapped = Object.create(backend) as VoiceBackend;
  return Object.assign(wrapped, {
    async startWake() {
      const ok = await start();
      listening = ok;
      if (ok) worker?.postMessage({ type: "reset" });
      return ok ? { available: true } : { available: false, hint: `The wake word couldn't start on this ${where}.` };
    },
    async stopWake() {
      listening = false;
      stale = true;
    },
    feedWake(pcm16: Int16Array) {
      if (listening && worker) worker.postMessage({ type: "frame", pcm: pcm16 }, [pcm16.buffer]);
    },
    onWake(callback: () => void) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
  } satisfies Pick<VoiceBackend, "startWake" | "stopWake" | "feedWake" | "onWake">);
}
