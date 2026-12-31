/**
 * Which structures of the body a text names. It reads the list of names it is given (names.json) on this device; nothing here touches the network.
 * The same reading as Humanome's Anki add-on, with the place of each name in the text. The quiz maker on humanome.co reads pasted notes with it too:
 * site.mjs copies this file there.
 */

type Lang = "en" | "la" | "de" | "fr" | "es" | "it" | "pt";
/** id, name, the four letters a quiz link uses for it (empty when no quiz asks it), and for a place on a bone the words that say which bone. */
type Thing = [string, string, string, number];
export interface Names { things: Thing[]; contexts: string[][]; weak: string[]; names: Partial<Record<Lang, Record<string, number[]>>>; called: Record<string, Record<string, string>> }

export const LANGUAGES: Record<string, string> = { en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", pt: "Português" };

export interface Found { id: string; name: string; code: string; from: number; to: number }
interface Word { say: string; from: number; to: number }

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** "Musculocutaneous n." and "N. medianus": the kind of a thing in a letter or two, after its name in English and before it in Latin. */
const SHORT: Record<string, [string, string]> = { n: ["nerve", "nervus"], nn: ["nerve", "nervi"], a: ["artery", "arteria"], aa: ["artery", "arteriae"], v: ["vein", "vena"], vv: ["vein", "venae"], m: ["muscle", "musculus"], mm: ["muscle", "musculi"] };
const STOP = /[.,;:!?()[\]{}|/\n#>*_]/;

/** What is not the note's own words, blanked out with every other letter kept in its place: properties, code, comments, addresses, tags of HTML. */
export function ownWords(markdown: string): string {
  const blank = (s: string) => s.replace(/[^\n]/g, " ");
  return markdown
    .replace(/^---\n[\s\S]*?\n---(?=\n|$)/, blank)
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, (block) => (/^...\s*3d-anatomy\b/.test(block) ? block.replace(/^.*|.*$/g, blank) : blank(block)))
    .replace(/%%[\s\S]*?%%|<!--[\s\S]*?-->/g, blank)
    .replace(/`[^`\n]*`|https?:\/\/[^\s)>\]]+|<[^>\n]+>/g, blank)
    // A link shows its text, not where it goes.
    .replace(/\[\[[^\]|\n]*\|/g, blank);
}

export class Reader {
  private read: Record<string, number[]>[] = [];
  private longest = new Map<string, number>();
  private own: Record<string, string> = {};
  private contexts: Set<string>[];
  private weak: Set<string>;

  constructor(private data: Names, language: string) {
    this.contexts = data.contexts.map((c) => new Set(c));
    this.weak = new Set(data.weak);
    this.use(language);
  }

  private thing(t: number): Thing | undefined { return this.data.things[t]; }
  private onDrawing(t: number): boolean { return this.thing(t)?.[0].startsWith("d:") ?? false; }
  private drawingOf(t: number): string { return (this.thing(t)?.[0] ?? "").slice(2).replace(/-[^-]*$/, ""); }

  /** English and Latin always, and one more language when the notes are written in it. */
  use(language: string): void {
    const { names, called } = this.data, more = language !== "en" && language in LANGUAGES ? [names[language as Lang] ?? {}] : [];
    this.read = [...more, names.en ?? {}, names.la ?? {}];
    this.own = called[language] ?? {};
    this.longest.clear();
    for (const names of this.read) {
      for (const name of Object.keys(names)) {
        const words = name.split(" "), first = words[0] ?? "";
        if (words.length > (this.longest.get(first) ?? 0)) this.longest.set(first, words.length);
      }
    }
  }

  private words(text: string): Word[] {
    const out: Word[] = [];
    let end = 0;
    for (const m of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
      const gap = text.slice(end, m.index), stopped = !out.length || STOP.test(gap);
      if (out.length && stopped) out.push({ say: "", from: end, to: end });
      if (gap.includes("&")) out.push({ say: "and", from: end, to: m.index });
      end = m.index + m[0].length;
      const short = /^\.(?![\p{L}\p{N}])/u.test(text.slice(end, end + 3)) && Object.prototype.hasOwnProperty.call(SHORT, m[0].toLowerCase()) ? SHORT[m[0].toLowerCase()] : undefined;
      if (short) {
        // Its full stop ends no sentence.
        end += 1;
        out.push({ say: stopped || m[0] !== m[0].toLowerCase() ? short[1] : short[0], from: m.index, to: end });
        continue;
      }
      for (const say of plain(m[0]).split(" ")) if (say) out.push({ say, from: m.index, to: end });
    }
    return out;
  }

  private lookup(name: string): number[] | undefined {
    for (const names of this.read) if (Object.prototype.hasOwnProperty.call(names, name)) return names[name];
    return undefined;
  }

  /** Every name in the text, in its order, each time it stands there. */
  every(text: string): Found[] {
    const words = this.words(text), near = new Set(words.map((w) => w.say));
    const hits: { name: string; things: number[]; from: number; to: number }[] = [];
    for (let i = 0; i < words.length; ) {
      const first = words[i];
      if (!first) break;
      let step = 1;
      for (let n = Math.min(this.longest.get(first.say) ?? 0, words.length - i); n > 0; n -= 1) {
        const run = words.slice(i, i + n), name = run.map((w) => w.say).join(" "), things = this.lookup(name);
        if (!things) continue;
        hits.push({ name, things, from: first.from, to: run[n - 1]?.to ?? first.to });
        step = n;
        break;
      }
      i += step;
    }
    // How many of the text's names stand on the same drawing: a "nucleus" beside a "ribosome" is one of a cell.
    const on = new Map<string, Set<string>>();
    for (const h of hits) for (const t of h.things) if (this.onDrawing(t)) on.set(this.drawingOf(t), (on.get(this.drawingOf(t)) ?? new Set()).add(h.name));
    return hits.flatMap((h) => {
      const t = this.choose(h.name, h.things, near, on), thing = t === undefined ? undefined : this.thing(t);
      return thing ? [{ id: thing[0], name: this.own[String(t)] ?? thing[1], code: thing[2], from: h.from, to: h.to }] : [];
    });
  }

  private choose(name: string, things: number[], near: Set<string>, on: Map<string, Set<string>>): number | undefined {
    const first = things[0];
    if (first === undefined) return undefined;
    const company = (t: number) => on.get(this.drawingOf(t))?.size ?? 0;
    if (this.onDrawing(first)) {
      const best = things.reduce((a, b) => (company(b) > company(a) ? b : a), first);
      return this.weak.has(name) && company(best) < 2 ? undefined : best;
    }
    const bone = (t: number) => this.contexts[this.thing(t)?.[3] ?? -1];
    const whole = things.find((t) => (this.thing(t)?.[3] ?? -1) < 0);
    if (whole !== undefined) return whole;
    // A place on a bone. Its bone decides between two of one name, and whether a single word is a place at all.
    const beside = things.find((t) => [...(bone(t) ?? [])].some((w) => near.has(w)));
    if (beside !== undefined) return beside;
    return !name.includes(" ") && name.length < 9 ? undefined : first;
  }

  /** The structures of a note, each once, in the order they are first named. */
  note(markdown: string): Found[] {
    const seen = new Set<string>();
    return this.every(ownWords(markdown)).filter((f) => !seen.has(f.id) && Boolean(seen.add(f.id)));
  }
}
