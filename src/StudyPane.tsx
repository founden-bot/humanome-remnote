import { useEffect, useMemo, useRef, useState } from "react";
import { EditorEvents, FocusEvents, GlobalEvent, QueueEvent, SettingEvents, type RNPlugin } from "@remnote/plugin-sdk";
import { current, latest, type Reading } from "./focus";
import { LANGUAGES, Reader, type Names } from "./reader";
import names from "./names.json";
import { combine, expand, EXAMPLE, MAX_PARTS, MIN_QUIZ, panel, quiz, SITE, type Part } from "./study";

function Viewer({ parts, language }: { parts: Part[]; language: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [dark, setDark] = useState(false);
  const targetOrigin = useRef(SITE);
  const seq = useRef(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(document.body.classList.contains("dark") || media.matches);
    const watch = new MutationObserver(update);
    update();
    watch.observe(document.body, { attributes:true, attributeFilter:["class"] });
    media.addEventListener("change", update);
    const timer = setTimeout(() => setSlow(true), 9000);
    function receive(event: MessageEvent) {
      if ((event.origin === SITE || event.origin === "null") && event.source === frame.current?.contentWindow && event.data?.humanomePanel === "ready") {
        targetOrigin.current = event.origin === "null" ? "*" : SITE;
        clearTimeout(timer);
        setReady(true);
      }
    }
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
      media.removeEventListener("change", update);
      window.removeEventListener("message", receive);
    };
  }, []);
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({
      humanomeCard: panel(parts, language, dark, "remnote-1.0.2", ++seq.current)
    }, targetOrigin.current);
  }, [ready, parts, language, dark]);
  return <div className="viewer">
    <iframe title="Humanome anatomy viewer" src={SITE + "/embed/cards"} ref={frame} referrerPolicy="no-referrer" />
    {!ready && <div role="status">{slow ? <>Viewer taking too long? <a target="_blank" rel="noopener noreferrer" href={expand(parts)}>Open the full view</a></> : "Loading the body…"}</div>}
  </div>;
}

const empty: Reading = { status:"empty", parts:[] };
type Mode = "start" | "follow" | "paste" | "example";

export function Study({plugin}: {plugin:RNPlugin}) {
  const [mode, setMode] = useState<Mode>("start");
  const [language, setLanguage] = useState("en");
  const [read, setRead] = useState<Reading>(empty);
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState<Part[]>([]);
  const [text, setText] = useState("");
  const [review, setReview] = useState(false);
  const reader = useMemo(() => new Reader(names as unknown as Names, language), [language]);
  useEffect(() => {
    const setting = latest<string>(setLanguage);
    const load = () => setting.schedule(async () => {
      const value = await plugin.settings.getSetting<string>("language").catch(() => undefined);
      return value && Object.hasOwn(LANGUAGES, value) ? value : "en";
    }, 0);
    load();
    let active = true;
    const enter = () => { active = false; setReview(true); };
    const leave = () => { active = false; setReview(false); };
    plugin.event.addListener(QueueEvent.QueueEnter, undefined, enter);
    plugin.event.addListener(QueueEvent.QueueExit, undefined, leave);
    plugin.event.addListener(SettingEvents.SettingChanged, "language", load);
    void plugin.queue.getNumRemainingCards().then(n => { if (active && n != null) enter(); }).catch(() => {});
    return () => {
      active = false;
      setting.cancel();
      plugin.event.removeListener(QueueEvent.QueueEnter, undefined, enter);
      plugin.event.removeListener(QueueEvent.QueueExit, undefined, leave);
      plugin.event.removeListener(SettingEvents.SettingChanged, "language", load);
    };
  }, [plugin]);
  useEffect(() => {
    if (mode !== "follow" || review) return;
    const task = latest<Reading>(v => { setRead(v); setBusy(false); });
    const refresh = () => {
      setBusy(true);
      task.schedule(() => current(plugin, reader), 240);
    };
    const events = [EditorEvents.EditorSelectionChanged, EditorEvents.EditorTextEdited,
      FocusEvents.FocusedRemChange, GlobalEvent.URLChange, GlobalEvent.GlobalOpenRem];
    for (const e of events) plugin.event.addListener(e, undefined, refresh);
    refresh();
    return () => {
      task.cancel();
      for (const e of events) plugin.event.removeListener(e, undefined, refresh);
    };
  }, [plugin, reader, mode, review]);

  function change(next: Mode) {
    setText(next === "example" ? EXAMPLE : "");
    setRead(empty);
    setKept([]);
    setBusy(next === "follow");
    setMode(next);
  }
  const matches = useMemo(() => mode === "follow" ? read.parts : reader.note(text), [mode, reader, read, text]);
  const parts = useMemo(() => combine(matches, kept), [matches, kept]);
  const round = quiz(parts, mode === "example" ? "example" : "sidebar");
  const fresh = parts.some(p => !kept.some(k => k.id === p.id));
  const following = mode === "follow";
  const paused = review || (following && read.status === "review");
  return <main className="study">
    <header><img src="./logo.svg" width="25" height="25" alt="" /><strong>3D Anatomy</strong>
      {mode !== "start" && <button className="plain" onClick={() => change("start")}>{following ? "Stop" : "Reset"}</button>}
    </header>
    {paused ? <p>Paused during flashcard practice. Return to your notes to see the body.</p> :
    mode === "start" ? <section>
      <h1>Find the structures in your notes</h1>
      <p>Click a line to explore it and its subpoints, or select a phrase to focus on just those words.</p>
      <button className="primary" onClick={() => change("follow")}>Follow my notes</button>
      <button onClick={() => change("paste")}>Paste a list</button>
      <button className="plain" onClick={() => change("example")}>Try an example</button>
      <p className="small">Matching happens on this device. The online Humanome viewer gets the anatomy names and IDs it needs, never your note text.</p>
    </section> : <>
      {following ? <div className="bar">
        <span>Following your notes</span>
        <button disabled={busy || !fresh} onClick={() => setKept(parts)}>Keep{kept.length ? " ("+kept.length+")" : ""}</button>
        {kept.length > 0 && <button onClick={() => setKept([])}>Clear kept</button>}
      </div> : <label>Names or notes
        <textarea value={text} placeholder="Scapula, humerus, radius, ulna…" rows={3} maxLength={40000}
          spellCheck={false} autoComplete="off" onChange={e => { setText(e.target.value); setMode("paste"); }} />
      </label>}
      <div className="result" aria-busy={busy}>
        {parts.length ? <>
          <div className="bar"><span>{parts.length} {parts.length === 1 ? "match" : "matches"}</span>
            <a href={expand(parts)} target="_blank" rel="noopener noreferrer">Larger view ↗</a></div>
          <Viewer parts={parts} language={language} />
          {round ? <a className="primary" href={round.url} target="_blank" rel="noopener noreferrer">Quiz me on {round.n} parts ↗</a> :
            <p className="small">{following ? "Keep these and click another line." : "Add more names."} A quiz needs {MIN_QUIZ} parts on the 3D body.</p>}
        </> : <div className="hint" role="status">
          <p>{!following && !text ? "Paste a list to see your first match." :
            following && read.status === "empty" ? "Click a line in your notes, or select a phrase." :
            following && read.status === "unavailable" ? "This line isn’t available. Select some text or paste it here." :
            "No matching anatomy yet. Try a full name like “biceps brachii”."}</p>
          {following && <button onClick={() => change("paste")}>Paste a list</button>}
        </div>}
        {busy && <div className="cover" role="status">Reading selection…</div>}
      </div>
      {(read.limited || parts.length === MAX_PARTS) && <p className="small">Showing up to {MAX_PARTS} matches from {read.limited ? "the line and its first 40 subpoints" : "this list"}. Select less to narrow the results.</p>}
    </>}
  </main>;
}
