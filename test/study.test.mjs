import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Reader, latest, current, panel, quiz, combine, expand, EXAMPLE } = await import(
  "data:text/javascript;base64," + Buffer.from(buildSync({ stdin: {
    contents:'export * from "./src/reader"; export * from "./src/study"; export * from "./src/focus";',
    resolveDir: process.cwd() }, bundle: true, write: false, format: "esm" }).outputFiles[0].contents).toString("base64"));
const names = require("../src/names.json");
const reader = new Reader(names,"en");
const secret = "PRIVATE-NOTE-673";
const ids = parts => parts.map(p=>p.id);
function editor(selection, cards) {
  return {
    queue:{getNumRemainingCards:async()=>cards},
    editor:{getSelectedText:async()=>selection ? {richText:[selection]} : undefined},
    focus:{getFocusedRem:async()=>({text:[secret,"Scapula"],backText:["Humerus"],children:Array.from({length:42},(_,i)=>i)})},
    rem:{findMany:async a=>{assert.equal(a.length,40); return [undefined,{text:["Radius"],backText:["ulna"]}]}},
    richText:{toString:async a=>a.join(" ")}
  };
}
test("a selection wins, and only the dictionary survives", async()=>{
  const result = await current(editor(secret+" femur, femur, tibia"),reader);
  assert.deepEqual(ids(result.parts),["p:femur","p:tibia"]);
  assert.deepEqual(Object.keys(result.parts[0]).sort(), ["code","id","name"]);
  const combined = combine(result.parts,reader.note(EXAMPLE+secret));
  const view = panel(combined,"en",false,"remnote-1.0",1);
  assert.deepEqual(Object.keys(view.found[0]).sort(), ["id","name"]);
  assert.equal(JSON.stringify([view,quiz(combined,"sidebar"),expand(combined),combined]).includes(secret),false);
  assert.equal(quiz(result.parts,"sidebar"),null);
});
test("upper limb exercise has more than five questions and every code is known",()=>{
  const parts = reader.note(EXAMPLE);
  const round = quiz(parts,"sidebar");
  assert.ok(round.n>5);
  const u = new URL(round.url);
  assert.equal(u.searchParams.get("utm_source"),"remnote");
  assert.deepEqual(u.searchParams.get("l").match(/.{4}/g),parts.filter(p=>p.code).map(p=>p.code));
  assert.equal(quiz([...parts,...parts],"example").n,round.n);
  assert.equal(quiz(parts,"web").url.includes("utm_"),false);
  assert.equal(combine(reader.note("humerus"),parts).length,parts.length);
  assert.equal(combine(names.things.map(([id,name,code])=>({id,name,code})),[]).length,80);
});
test("front, back, first 40 children, missing rows",async()=>{
  const result = await current(editor(),reader);
  assert.deepEqual(ids(result.parts),["p:scapula","p:humerus","p:radius","p:ulna"]);
  assert.equal(result.limited,true);
  assert.equal(quiz(result.parts,"sidebar").n,4);
});
test("no card hints or editor reads in review, including the last card",async()=>{
  const host=editor("patella",0);
  host.editor.getSelectedText=async()=>{throw Error("unexpected read")};
  assert.equal((await current(host,reader)).status,"review");
  assert.equal((await current({},reader)).status,"unavailable");
});
test("late answers after moving or stopping cannot replace the current line",async()=>{
  const applied=[];
  const job=latest(x=>applied.push(x));
  const delayed=Promise.withResolvers(),started=Promise.withResolvers();
  job.schedule(()=>{started.resolve();return delayed.promise},0);
  await started.promise;
  job.schedule(async()=>"later note",0);
  await new Promise(resolve=>setTimeout(resolve,10));
  delayed.resolve("first note");
  job.schedule(async()=>"cancelled",0);
  job.cancel();
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.deepEqual(applied,["later note"]);
});
test("Latin and the chosen language work together",()=>{
  const german=new Reader(names,"de");
  assert.deepEqual(ids(german.note("Oberschenkelknochen, tibia")),["p:femur","p:tibia"]);
});
