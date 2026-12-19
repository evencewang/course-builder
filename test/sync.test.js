import test from "node:test"
import assert from "node:assert/strict"
import {startSync, syncAction} from "../reader/sync.js"

const course = {units:[{id:"01", pages:[{id:"start"},{id:"next"}]}]}
const open = {current:"01",view:"lesson",logs:{"unit-01":{lessonId:"start",answers:{q:[]},drafts:{},hints:{}}},reviews:{}}
const empty = {owner:"abc",revision:0,state:null}
const laptop = structuredClone(open)
laptop.logs["unit-01"].lessonId = "next"
const remote = {owner:"abc",revision:1,state:laptop}

test("a fresh device and an old first-page visit both pull the laptop's bookmark", () => {
  for (const device of [open,{logs:{},reviews:{}}]) {
    const fresh = startSync(course, device)
    assert.equal(syncAction(fresh,empty,device),"same")
    assert.equal(syncAction(fresh,remote,device),"download")
  }
  const saved = startSync(course,laptop)
  assert.equal(syncAction(saved,empty,laptop),"upload")
  assert.equal(syncAction(saved,remote,laptop),"same")
})

test("preserve first-page work even without a submission", () => {
  for (const change of [{notes:"first"},{drafts:{memo:"words"}},{hints:{q:true}},{answers:{q:[{}]}},{cases:{a:{reply:"my case"}}}]) {
    const local = structuredClone(open)
    Object.assign(local.logs["unit-01"],change)
    const s = startSync(course,local)
    assert.equal(syncAction(s,remote,local),"conflict")
    assert.equal(syncAction(s,empty,local),"upload")
  }
  assert.equal(startSync(course,{...open,reviews:{card:{due:1}}}).dirty,true)
})

test("retries, concurrent writes, missing snapshots and changed sign-ins", () => {
  const local = startSync(course,{...laptop,_sync:{owner:"abc",revision:1,dirty:true}})
  const changed = {...laptop,view:"quiz"}
  assert.equal(syncAction(local,remote,changed),"upload")
  assert.equal(syncAction(local,{...remote,revision:2},changed),"conflict")
  assert.equal(syncAction(local,{...remote,revision:2,state:changed},changed),"same")
  assert.equal(syncAction(local,empty,changed),"conflict")
  assert.equal(syncAction(local,{...remote,owner:"b"},changed),"account")
  assert.throws(() => syncAction(local,{...remote,state:null},changed))
  assert.throws(() => startSync(course,{...laptop,_sync:{revision:-1}}))
})
