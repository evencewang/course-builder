import test from "node:test"
import assert from "node:assert/strict"
import { grade, restore, reviewQueue, schedule, score } from "../reader/logic.js"
import { bounds, ticks } from "../reader/explorer.js"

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
})
