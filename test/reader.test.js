import test from "node:test"
import assert from "node:assert/strict"
import { caseStatus, checkReply, dueCases, grade, positions, restore, reviewQueue, schedule, score, shuffledIndices, solved, submitCase } from "../reader/logic.js"
import { bounds, ticks } from "../reader/explorer.js"
import { coursePlace } from "../reader/library.js"

test("library distinguishes a new course, a saved lesson, assessment work and the guide", () => {
  const course = {units:[{id:"a",title:"First"},{id:"b",title:"Second",pages:[{id:"x",title:"Learn"},{id:"y",title:"Try"}]}]}
  const state = {logs:{"unit-b":{lessonId:"y"}}}
  assert.equal(coursePlace(course,state),"")
  state.current = "b"
  assert.equal(coursePlace(course,state),"Unit 2, lesson 2 · Try")
  state.logs["unit-b"].lessonId = "retired"
  assert.equal(coursePlace(course,state),"Unit 2, lesson 1 · Learn")
  state.current = "a"
  assert.equal(coursePlace(course,state),"Unit 1 · First")
  state.view = "quiz"
  assert.equal(coursePlace(course,state),"Unit 1 · Quiz")
  state.view = "guide"
  assert.equal(coursePlace(course,state),"Course guide")
})

test("ordered checks, matched clues and numeric practice respond to the submitted step", () => {
  const q = { key:"practice-1234abcd", order:["Pour","Bake","Cool"], hint:"Check the heat", why:"It sets." }
  const m = { ...q, order:undefined, pairs:[["east","right"],["west","left"],["north","up"]] }
  for (const prompt of [q,m]) {
    const order=shuffledIndices(prompt)
    assert.deepEqual(order, shuffledIndices(prompt))
    assert.notDeepEqual(order,[0,1,2])
    assert.deepEqual(order.toSorted(),[0,1,2])
    assert.throws(()=>checkReply(prompt,"0,1"))
    assert.throws(()=>checkReply(prompt,"0,1,1"))
    assert.throws(()=>checkReply(prompt,"0,1,5"))
    assert.throws(()=>checkReply(prompt,",1,2"))
    assert.equal(checkReply(prompt,"0,1,2").correct,true)
  }
  assert.deepEqual(positions(m,"2,-1,-1"),[2,-1,-1])
  assert.deepEqual(positions(q,"2,0"),[2,0])
  assert.match(checkReply(q,"0,2,1").cue,/step 2/)
  assert.match(checkReply(m,"0,2,1").cue,/west/)
  assert.equal(checkReply({answer:0.75},"3/4").correct,true)
  assert.equal(checkReply({choices:["x","y"],answer:"y",feedback:["why x?","yes"]},"x").cue,"why x?")
})

test("practice persists across backup and restore without affecting grades or scheduled reviews", () => {
  const q={key:"practice-abcdefgh",answer:3}
  const page={id:"p1",checks:[q]}
  const unit={id:"ch",pages:[page],questions:[{key:"a"}],cards:[{key:"f"}]}
  const course={id:"example",units:[unit]}
  const log={answers:{},hints:{},drafts:{"notes-p1":"my notes"},lessonId:"p1"}
  const state={course:course.id,version:1,reviews:{},logs:{"unit-ch":log}}
  const original=score(unit,log)
  log.answers[q.key]=[{reply:"1",help:false,correct:false}]
  assert.equal(solved(page,log),0)
  log.answers[q.key].push({reply:"6/2",help:true,correct:true})
  assert.equal(solved(page,log),1)
  assert.deepEqual(score(unit,log),original)
  assert.deepEqual(reviewQueue(course,state,0),[])
  assert.deepEqual(restore(course,JSON.stringify(state)),state)
  log.answers[q.key][1].reply="2"
  assert.throws(()=>restore(course,JSON.stringify(state)))
})

test("grade a decimal, typed minus, fraction and choice without evaluating input", () => {
  assert.equal(grade({ answer: -0.75 }, "−3 / 4"), true)
  assert.equal(grade({ answer: 0.1 + 0.2 }, "0.3"), true)
  assert.equal(grade({ answer: 1/3, tolerance: 0.005 }, ".33"), true)
  assert.equal(grade({ answer: 1/3, tolerance: 0.005 }, ".34"), false)
  assert.equal(grade({ answer: 0 }, "0"), true)
  assert.equal(grade({ answer: "a", choices: ["a", "b"] }, "b"), false)
  assert.equal(grade({}, "my reasoning"), null)
  for (const reply of ["", "1/0", "2/3/4", "NaN", "1/1e999", "2+3", "0x10", "1/"]) {
    assert.throws(() => grade({answer: 0}, reply))
  }
})

test("progress distinguishes initial attempts, hints, self-grading and a new demonstration", () => {
  const unit = { questions: [..."abcde"].map(key => ({key})), project: true, exam: true }
  const solo = { correct: true, help: false }
  const assisted = { ...solo, help: true }
  const log = { answers: {a:[solo], b:[assisted,solo], c:[solo], d:[assisted], e:[{correct:null}]} }
  assert.deepEqual(score(unit, log), { first:2, independent:3, marked:4, total:5, required:4, ready:false, complete:false })
  log.answers.e = [solo]
  assert.equal(score(unit, log).ready, true)
  assert.equal(score(unit, log).complete, false)
  Object.assign(log,{ project:"report", submitted:true, checked:true })
  assert.equal(score(unit, log).complete,false)
  log.evidence = "New problem with a different constraint"
  assert.equal(score(unit, log).complete,true)
  unit.questions[0].key = "replacement"
  assert.equal(score(unit, log).complete,false)
})

test("review only opened units, advance intervals, reset after a miss and ignore outdated items", () => {
  const unit = { id:"a", questions:[{key:"x"}], cards:[{key:"p"}] }
  const course = { units:[unit] }
  const state = { logs:{}, reviews:{"old-card":{due:0}} }
  assert.equal(reviewQueue(course,state,0).length,0)
  state.logs["unit-a"] = {answers:{x:[{correct:false}]}}
  assert.equal(reviewQueue(course,state,0)[0].key,"a-p")
  let r
  for (const days of [1,3,7,14,30,30]) {
    r = schedule(r,true,0)
    assert.equal(r.due, days*86400000)
  }
  state.reviews["a-p"] = schedule(r,false,200)
  assert.equal(reviewQueue(course,state,600199).length,0)
  assert.equal(reviewQueue(course,state,600200).length,1)
  unit.cards = []
  assert.deepEqual(reviewQueue(course,state,Infinity),[])
})

test("restore preserves work and refuses wrong courses or malformed responses", () => {
  const course = { id:"c" }
  const log = { answers:{q:[{reply:"a",correct:null,help:false}]}, drafts:{}, hints:{}, notes:"my work" }
  const state = { version:1, course:"c", logs:{"unit-1":log}, reviews:{} }
  assert.deepEqual(restore(course, JSON.stringify(state)), state)
  assert.throws(() => restore({ id:"other" }, JSON.stringify(state)))
  log.answers.q[0].correct = "yes"
  assert.throws(() => restore(course, JSON.stringify(state)))
})

test("all settings share a nondegenerate range and readable axis labels", () => {
  assert.deepEqual(bounds([{bars:[["a", -5]]}, {bars:[["a", 3]]}]).y,[-5,3])
  assert.deepEqual(bounds([{bars:[["b", 0]]}]).y,[-1,1])
  assert.deepEqual(bounds([{series:[{points:[[1,4],[2,10]]}]}]), {x:[1,2],y:[0,10]})
  assert.deepEqual(ticks(2020,2024).map(t => t[1]),[2020,2021,2022,2023,2024])
  assert.deepEqual(ticks(0,3).map(t => t[1]),[0,1,2,3])
  assert.deepEqual(ticks(0,11).map(t => t[1]),[0,2.75,5.5,8.25,11])
})

test("a quiz retry and old evidence cannot substitute for a new case or its later check", () => {
  const unit = { id:"1", questions:[{key:"q"}], cases:[
    {key:"a",target:"share",answer:0.75}, {key:"b"}
  ] }
  const course = { id:"c", units:[unit] }
  const log = { hints:{},drafts:{},answers:{q:[
    {reply:"1",correct:false,help:true},{reply:"2",correct:true,help:false}
  ]}, evidence:"older work" }
  const state = { version:1,course:"c",logs:{"unit-1":log},reviews:{} }
  assert.deepEqual(restore(course,JSON.stringify(state)),state)
  assert.equal(score(unit,log).ready,true)
  assert.equal(score(unit,log).complete,false)
  const attempt = {reply:"a calculation",value:"3/4"}
  log.cases = {a:attempt}
  submitCase(unit.cases[0],attempt,100)
  assert.equal(score(unit,log).complete,false)
  assert.throws(() => submitCase(unit.cases[0],attempt,120),/already/)
  Object.assign(attempt,{correct:true,passedAt:200})
  assert.equal(score(unit,log).complete,true)
  const next = 200 + 7*86400000
  assert.deepEqual(dueCases(course,state,next-1),[])
  assert.equal(dueCases(course,state,next)[0].unit.id,"1")
  log.cases.b = {reply:"fresh decision"}
  submitCase(unit.cases[1],log.cases.b,next)
  assert.equal(caseStatus(unit, log).revisited,false)
  Object.assign(log.cases.b,{correct:true,passedAt:next+1})
  assert.equal(caseStatus(unit, log).revisited,true)
  assert.deepEqual(dueCases(course,state,Infinity),[])
  assert.deepEqual(restore(course,JSON.stringify(state)),state)
  log.cases.b.submittedAt = next-1
  assert.throws(() => restore(course,JSON.stringify(state)))
})

test("repairs preserve the original failed answer and start the delay only when verified", () => {
  const first = {key:"a",target:"cost",answer:17}
  const u = {id:"x",questions:[{key:"q"}],cases:[first,{key:"b"}]}
  const c = {id:"c", units:[u]}
  const a = {value:"12"}
  const log = {cases:{a},answers:{},hints:{},drafts:{}}
  const data = {version:1,course:"c",logs:{"unit-x":log},reviews:{}}
  assert.throws(() => submitCase(first,a,123),/reasoning/)
  a.reply = "assumed free setup"
  a.value = "inf"
  assert.throws(() => submitCase(first,a,123),/fraction/)
  assert.equal(a.submittedAt,undefined)
  a.value = "12"
  submitCase(first,a,123)
  assert.equal(a.correct,false)
  assert.equal(caseStatus(u,log).due,null)
  a.passedAt = 150
  assert.throws(() => restore(c,JSON.stringify(data)))
  Object.assign(a,{revision:"recomputed setup",revealed:true})
  assert.deepEqual(restore(c,JSON.stringify(data)),data)
  assert.equal(caseStatus(u,log).due,150+7*86400000)
  assert.equal(a.value,"12")
  a.value = ""
  assert.throws(() => restore(c,JSON.stringify(data)))
})
