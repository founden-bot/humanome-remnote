/** Shared with humanome.co/remnote-3d-anatomy. The dictionary supplies every id, label and quiz code. */
export const SITE = "https://humanome.co";
export const GUIDE = "/remnote-3d-anatomy";
export const EXAMPLE = "Scapula and clavicle\n- Humerus >> upper arm\n- Radius and ulna >> forearm\n- Scaphoid, lunate and capitate >> wrist";
export const MAX_PARTS = 80;
export const MIN_QUIZ = 4;
export type Part = { id: string; name: string; code: string };
export function combine(current: Part[], kept: Part[]): Part[] {
  const ids = new Set<string>();
  return [...current, ...kept].filter(p => !ids.has(p.id) && ids.add(p.id)).slice(0, MAX_PARTS)
    .map(({id, name, code}) => ({id, name, code}));
}

export function quiz(parts: Part[], campaign: "sidebar" | "example" | "web" | "expand") {
  const codes = [...new Set(parts.map(p => p.code).filter(Boolean))];
  if (codes.length < MIN_QUIZ) return null;
  const tags = campaign === "web" ? "" : `&utm_source=remnote&utm_medium=plugin&utm_campaign=${campaign}`;
  return { n: codes.length, missed: false, url: `${SITE}/?quiz=list&l=${codes.join("")}${tags}` };
}

export function expand(parts: Part[]) {
  return `${SITE}${GUIDE}?utm_source=remnote&utm_medium=plugin&utm_campaign=expand#parts=${parts.map(p=>p.id).join(",")}`;
}

/** Keep only public labels. Never pass along a match's offsets, the Rem id or its contents. */
export function panel(parts: Part[], lang: string, dark: boolean, version: string, card: number) {
  return { card, side: "answer" as const, note: true, source: "remnote" as const, lang, dark, version,
    found: parts.map(({ id, name }) => ({ id, name })) };
}
