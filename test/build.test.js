import test from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { compile, readCourse } from "../build.mjs"

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "course-builder-"))
  t.after(() => rmSync(dir, { recursive:true, force:true }))
  const write = (file, data) => writeFileSync(join(dir, file), typeof data === "string" ? data : JSON.stringify(data))
  const unit = {id:"one", section:"Intro", title:"A unit", opening:"Predict", lesson:"unit.md", quiz:"quiz.json"}
  const manifest = {id:"audit", title:"A course", goal:"Check an answer", pace:"One hour", units:[unit]}
  const quiz = {questions:[{prompt:"Three divided by two?", answer:1.5, hint:"Divide", why:"3/2"}],cards:[["Front","Back"]]}
  write("unit.md", "# One\n\nCompute $3/2$ on paper.")
  write("course.json",manifest)
  write("quiz.json",quiz)
  return {dir, write, unit, manifest, quiz}
}

test("the example is current and the Anki export contains a tagged line per card", () => {
  const output = compile("example")
  for (const [file, content] of Object.entries(output)) assert.equal(readFileSync("example/"+file,"utf8"),content)
  const rows = output["review.txt"].trim().split("\n").slice(3)
  assert.equal(rows.length, 4)
  assert.ok(rows.every(r => r.split("\t").length === 3 && r.includes("clear-instructions::")))
  const units = readCourse("example").units
  assert.match(units[1].pages[0].html, /data-go="0"[^>]*data-lesson="handoff"/)
  assert.equal(units.flatMap(u => u.pages).length, 4)
  assert.equal(units.flatMap(u => u.pages.flatMap(p => p.checks)).length, 8)
  assert.equal(units[1].visual.frames.length,3)
})

test("only explicit HTTPS sync builds include the network client", t => {
  const {dir,write,manifest} = fixture(t)
  assert.doesNotMatch(compile(dir)["study.html"], /fetch\(|connect-src/)
  for (const origin of ["http://example.org","https://user@example.org","https://example.org/","null",false]) {
    write("course.json",{...manifest, syncOrigin:origin})
    assert.throws(() => compile(dir), /syncOrigin/)
  }
  write("course.json",{...manifest, syncOrigin:"https://example.org"})
  const html = compile(dir)["study.html"]
  assert.match(html,/connect-src 'self';/)
  assert.match(html,/fetch\("\/api\/progress\//)
})

test("lesson content, checks, visual controls and optional sources remain separate", t => {
  const {dir,write,quiz} = fixture(t)
  const q = quiz.questions[0]
  const table = {title:"Steps",prompt:"Guess",control:"Time",hint:"Count",columns:["Time","Total"],
    frames:[{label:"one",rows:[["start",0]],reading:"none",reason:"new"},
            {label:"two",rows:[["end",2]],reading:"two",reason:"restocked"}]}
  const block = (tag, data) => "```"+tag+"\n"+JSON.stringify(data)+"\n```"
  const unit = `# Chapter\n\n## [intro] Safe <page>\n\nTry it.\n\n${block("check",q)}\n\n${block("explore",table)}
\n## [again] Count\n\n[Back](unit.md#intro)\n\n${block("check",{...q,prompt:"Which count?"})}
\n## Optional sources\n\n[Optional](https://example.org)`
  write("unit.md",unit)
  const built=readCourse(dir).units[0]
  assert.deepEqual(built.pages.map(p => p.id),["intro","again"])
  assert.match(built.pages[0].html,/data-check="0"/)
  assert.match(built.pages[0].html,/data-explore="0"/)
  assert.doesNotMatch(built.pages[0].html,/example\.org|1\.5/)
  assert.match(built.sources,/example\.org/)
  assert.notEqual(built.pages[0].checks[0].key,built.questions[0].key)
  for (const [bad,match] of [
    [unit.replace("#intro","#missing"),/Unknown lesson link/],
    [unit.replace("[again]","[intro]"),/unique lesson ID/],
    [unit.replace("Which count?",q.prompt),/repeats an inline/],
    [unit.replace('["start",0]','["start"]'),/per column/],
    [unit.replace(block("check",q),""),/every lesson/],
    [unit.replace('{"prompt"', '{"bad"}'),/invalid JSON/],
  ]) {
    write("unit.md",bad)
    assert.throws(() => readCourse(dir),match)
  }
})

test("reject ambiguous tasks and broken challenge data", t => {
  const {dir,write,unit,manifest} = fixture(t)
  const base = {prompt:"Try",hint:"Notice",why:"Reason"}
  const lesson = (q) => "## [start] Start\n\n```check\n" + JSON.stringify({...base,...q}) + "\n```"
  for (const bad of [{order:["a","b","a"]},{pairs:[["a","x"],["b","x"]]},
    {order:["a","b","c"],answer:0},{choices:["x","y"],answer:"x",feedback:["only one"]},
    {pairs:[["a","x"],["b","y"]],choices:["x","y"]},{}]) {
    write("unit.md",lesson(bad))
    assert.throws(() => readCourse(dir))
  }
  unit.visual="time.json"
  write("course.json",manifest)
  write("unit.md",lesson({answer:1})+"\n\n<!-- visual -->")
  const frame={label:"first",reading:"one",reason:"why",events:[["a",1]],hit:true}
  const data={...base,title:"Time",control:"Step",goal:"Find it",measure:"s",frames:[frame,{...frame}]}
  write("time.json",data)
  assert.throws(()=>readCourse(dir),/goal/)
  data.frames[1].hit=false
  data.frames[1].events=[["a",0]]
  write("time.json",data)
  assert.throws(()=>readCourse(dir),/durations/)
  data.frames[1].events=[["a",2]]
  write("time.json",data)
  assert.match(readCourse(dir).units[0].pages[0].html,/id="explorer"/)
  data.compare = "Method"
  data.frames[1].label = "second"
  data.frames = ["bake","steam"].flatMap(setting => data.frames.map(f => ({...f,setting})))
  write("time.json",data)
  assert.equal(readCourse(dir).units[0].visual.frames.length,4)
  data.frames.pop()
  write("time.json",data)
  assert.throws(() => readCourse(dir), /slider labels/)
})

test("math renders and text cannot break out of the embedded data", t => {
  const { dir, write, manifest } = fixture(t)
  manifest.title = "</script><script>unexpected()</script>"
  write("course.json",manifest)
  write("unit.md", "Use $x^2$. <img src=x onerror=alert(1)> [bad](javascript:alert(1))")
  const html = compile(dir)["study.html"]
  const [data] = JSON.parse(html.match(/id="course">([\s\S]*?)<\/script>/)[1])
  assert.equal(data.title,manifest.title)
  assert.match(data.units[0].lesson,/<math/)
  assert.doesNotMatch(data.units[0].lesson,/<img|href="javascript:/)
  assert.doesNotMatch(html,/<script>unexpected/)
})

test("a library includes only selected courses and keeps their IDs and decks separate", t => {
  const {dir} = fixture(t)
  const embedded = html => JSON.parse(html.match(/id="course">([\s\S]*?)<\/script>/)[1])
  const one = compile(dir)
  const two = compile(dir, ["example"])
  assert.deepEqual(embedded(one["study.html"]).map(c => c.id), ["audit"])
  assert.deepEqual(embedded(two["study.html"]).map(c => c.id), ["audit","clear-instructions"])
  assert.equal(one["review.txt"], two["review.txt"])
  assert.throws(() => compile(dir, [dir]), /unique course id/)
})

test("reject mismatched answers, trimmed duplicates, corrupt cards and unmatched exam keys", t => {
  const {dir,write,unit,manifest,quiz} = fixture(t)
  for (const edits of [{choices:["a","b"],answer:"c"},{choices:[" a","b"],answer:" a"},{tolerance:-1}]) {
    write("quiz.json",{...quiz, questions:[{...quiz.questions[0], ...edits}]})
    assert.throws(() => readCourse(dir),/question 1/)
  }
  write("quiz.json",{...quiz,cards:[["A\tB","C"]]})
  assert.throws(() => readCourse(dir),/cards/)
  unit.exam = "test.md"
  write("course.json",manifest)
  assert.throws(() => readCourse(dir),/exam and key/)
})

test("linked content must stay in the course folder, including symlinks", t => {
  const {dir,write,unit,manifest} = fixture(t)
  symlinkSync(new URL("../SKILL.md", import.meta.url),join(dir,"out.md"))
  unit.lesson = "out.md"
  write("course.json",manifest)
  assert.throws(() => readCourse(dir),/leaves the course/)
})

test("images require descriptive text, local data and a matching signature", t => {
  const {dir,write} = fixture(t)
  write("unit.md","![Map](https://example.org/a.png)")
  assert.throws(() => readCourse(dir),/course-local/)
  write("unit.md","![Map](map.png)")
  write("map.png","not a PNG")
  assert.throws(() => readCourse(dir),/Invalid image/)
  const pixel = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDv8FAAAAABJRU5ErkJggg=="
  writeFileSync(join(dir,"map.png"),Buffer.from(pixel,"base64"))
  assert.ok(readCourse(dir).units[0].lesson.includes("data:image/png;base64,"+pixel))
  write("unit.md","![](map.png)")
  assert.throws(() => readCourse(dir),/alt text/)
})

test("a chart must have a valid second frame and marker", t => {
  const {dir,write,unit,manifest} = fixture(t)
  const frame = {label:"low",reading:"one",reason:"count",bars:[["Value",1]]}
  const visual = {title:"Move",prompt:"Predict",control:"Size",hint:"Try",frames:[frame]}
  unit.visual = "steps.json"
  write("course.json",manifest)
  write("steps.json",visual)
  assert.throws(() => readCourse(dir),/two frames/)
  visual.frames.push({...frame, label:"high",bars:[["Value",2]]})
  write("steps.json",visual)
  write("unit.md","## Introduction\n\n<!-- visual -->\n\n## Explanation")
  assert.match(readCourse(dir).units[0].lesson,/Introduction[\s\S]*id="explorer"[\s\S]*Explanation/)
})

test("case pairs add a distinct application and preserve history on existing questions", t => {
  const {dir,write,unit,manifest,quiz} = fixture(t)
  const old = readCourse(dir).units[0]
  const example = {prompt:"Compute the total",target:"Minutes",answer:5,criteria:["Arithmetic","Units"],repair:"Try a new rate",check:"Check using a table"}
  const later = {prompt:"Choose the faster trip",criteria:["Comparison","Cost"],repair:"Reverse the route",check:"Use the changed costs"}
  unit.workshop = "lab.md"
  write("course.json",manifest)
  write("lab.md","Construct a counterexample.")
  write("unit.md","Try [the workshop](lab.md).")
  for (const cases of [[example],[example,example],[example,{...later,criteria:[]}],[example,{...later,answer:1}],[example,{...later,repair:quiz.questions[0].prompt}]]) {
    write("quiz.json",{...quiz,cases})
    assert.throws(() => readCourse(dir))
  }
  write("quiz.json",{...quiz,cases:[example,later]})
  const revised = readCourse(dir).units[0]
  assert.equal(revised.questions[0].key,old.questions[0].key)
  assert.match(revised.lesson,/data-tab="workshop"/)
  assert.match(revised.workshop,/counterexample/)
  assert.notEqual(revised.cases[0].key,revised.cases[1].key)
  write("quiz.json",{...quiz,cases:[{...example,answer:8},later]})
  assert.notEqual(revised.cases[1].key,readCourse(dir).units[0].cases[1].key)
})
