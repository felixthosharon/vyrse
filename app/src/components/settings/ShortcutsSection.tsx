import type { ReactNode } from "react";
import { useVyrse } from "@/lib/vyrse/store";
import {
  DICTATE_SHORTCUTS,
  EXPLAIN_SHORTCUTS,
  QUICK_SHORTCUTS,
  TALK_SHORTCUTS,
  type DictateShortcut,
  type ExplainShortcut,
  type QuickShortcut,
  type TalkShortcut,
} from "@/lib/vyrse/types";
import { Dropdown, Row, Section } from "./controls";

/** Key caps for a shortcut label such as "Ctrl + Shift + Space" or "Shift+Enter". */
export function Keys({ keys }: { keys: string }) {
  const parts = keys.split(/\s*\+\s*/).filter(Boolean);
  return (
    <span className="inline-flex shrink-0 flex-wrap items-center justify-end gap-1">
      {parts.map((k, i) => (
        <kbd
          key={`${k}-${i}`}
          className="liquid relative min-w-[1.65rem] rounded-lg px-1.5 py-0.5 text-center font-mono text-[10.5px] leading-[1.35rem] text-foreground"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

function KeyRow({ keys, children }: { keys: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4">
      <span className="min-w-0 text-[12.5px] leading-snug text-foreground">{children}</span>
      <Keys keys={keys} />
    </div>
  );
}

/** Everything VYRSE does from the keyboard, in one place (PC only). */
export const IN_APP_SHORTCUTS: { keys: string; does: string }[] = [
  { keys: "Ctrl + K", does: "Command palette: every action and setting, or ask VYRSE anything" },
  { keys: "Ctrl + N", does: "New conversation" },
  { keys: "Ctrl + H", does: "Conversation history" },
  { keys: "Ctrl + ,", does: "Settings" },
  { keys: "Ctrl + /", does: "This list of shortcuts" },
  { keys: "Enter", does: "Send your message" },
  { keys: "Shift + Enter", does: "New line in your message" },
  { keys: "Esc", does: "Stop VYRSE talking, close what's open, back to the orb" },
];

export function ShortcutsSection() {
  const { settings: s, setSettings } = useVyrse();
  return (
    <>
      <Section title="Anywhere on your PC">
        <p className="-mt-1 text-[11px] leading-relaxed text-muted-foreground">
          These work in any app or game, even while VYRSE is minimised. Pick a different key if one clashes with
          something you use.
        </p>
        <Row label="Talk shortcut" hint="talk to VYRSE · press again to cancel">
          <Dropdown
            value={s.talkShortcut}
            onChange={(v) => setSettings({ talkShortcut: v })}
            label="Talk shortcut"
            options={(Object.keys(TALK_SHORTCUTS) as TalkShortcut[]).map((k) => ({ value: k, label: TALK_SHORTCUTS[k].label }))}
          />
        </Row>
        <Row label="Quick ask" hint="a small ask bar over any app or game">
          <Dropdown
            value={s.quickShortcut ?? "alt+space"}
            onChange={(v) => setSettings({ quickShortcut: v })}
            label="Quick ask"
            options={(Object.keys(QUICK_SHORTCUTS) as QuickShortcut[]).map((k) => ({ value: k, label: QUICK_SHORTCUTS[k].label }))}
          />
        </Row>
        <Row label="What's this?" hint="drag a box over anything on screen and VYRSE explains it">
          <Dropdown
            value={s.explainShortcut ?? "ctrl+alt+e"}
            onChange={(v) => setSettings({ explainShortcut: v })}
            label="What's this?"
            options={(Object.keys(EXPLAIN_SHORTCUTS) as ExplainShortcut[]).map((k) => ({ value: k, label: EXPLAIN_SHORTCUTS[k].label }))}
          />
        </Row>
        <Row label="Dictate anywhere" hint="types what you say into any app · pause or press again to finish">
          <Dropdown
            value={s.dictateShortcut}
            onChange={(v) => setSettings({ dictateShortcut: v })}
            label="Dictate anywhere"
            options={(Object.keys(DICTATE_SHORTCUTS) as DictateShortcut[]).map((k) => ({ value: k, label: DICTATE_SHORTCUTS[k].label }))}
          />
        </Row>
        <KeyRow keys="Esc">Stop VYRSE while it's using an app for you</KeyRow>
        <KeyRow keys="Esc">Close the Quick ask bar, or cancel What's this?</KeyRow>
      </Section>
      <Section title="Inside VYRSE">
        {IN_APP_SHORTCUTS.map((k) => (
          <KeyRow key={k.keys} keys={k.keys}>
            {k.does}
          </KeyRow>
        ))}
      </Section>
      <Section title="In the command palette">
        <KeyRow keys="↑ + ↓">Move through the results</KeyRow>
        <KeyRow keys="Enter">Run it, or ask VYRSE what you typed</KeyRow>
        <KeyRow keys="Esc">Close it</KeyRow>
      </Section>
    </>
  );
}
