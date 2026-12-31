import type { RNPlugin, RichTextInterface } from "@remnote/plugin-sdk";
import type { Reader } from "./reader";
import { combine, type Part } from "./study";

export type Reading = { status: "empty" | "review" | "unavailable" | "read"; parts: Part[]; limited?: boolean };
const CHILD_LIMIT = 40;

/** One level under the focused line. Do not fetch a document, its parents, or a reference graph. */
export async function current(plugin: RNPlugin, reader: Reader): Promise<Reading> {
  try {
    if (await plugin.queue.getNumRemainingCards() != null) return { status:"review", parts:[] };
    const selection = await plugin.editor.getSelectedText();
    if (selection?.richText?.length) {
      const selectionText = await plugin.richText.toString(selection.richText);
      if (selectionText.trim()) return { status:"read", parts:combine(reader.note(selectionText), []) };
    }
    const rem = await plugin.focus.getFocusedRem();
    if (!rem) return { status:"empty", parts:[] };
    const children = rem.children ?? [];
    const nested = children.length ? await plugin.rem.findMany(children.slice(0, CHILD_LIMIT)) : [];
    const rich = [rem, ...(nested ?? []).filter(Boolean)].flatMap(row => [row.text, row.backText])
      .filter((text): text is RichTextInterface => !!text?.length);
    const lines = await Promise.all(rich.map(line => plugin.richText.toString(line)));
    const parts = combine(reader.note(lines.join("\n")), []);
    return { status:"read", parts, limited:children.length > CHILD_LIMIT };
  } catch {
    return {status:"unavailable", parts:[]};
  }
}

/** Ignore a late read when the student has edited, switched notes, stopped following, or left the widget. */
export function latest<T>(apply: (v:T)=>void) {
  let generation = 0;
  let task: ReturnType<typeof setTimeout> | undefined;
  function cancel() {
    generation++;
    clearTimeout(task);
  }
  return { cancel, schedule(read: ()=>Promise<T>, delay:number) {
    cancel();
    const ticket = generation;
    task = setTimeout(async () => {
      const result = await read();
      if (ticket === generation) apply(result);
    }, delay);
  }};
}
