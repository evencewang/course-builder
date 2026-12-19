// Old readers create empty unit logs and answer lists just by rendering the first page.
export function startSync(course, state) {
  const saved = state._sync
  if (saved) {
    if (!validCheckpoint(saved) || typeof saved.dirty !== "boolean") throw new Error("Invalid sync record")
    return { owner:saved.owner, revision:saved.revision, dirty:saved.dirty }
  }
  const first = course.units[0]
  const dirty = Boolean((state.current && state.current !== first.id) ||
    (state.view && state.view !== "lesson") || Object.keys(state.reviews).length ||
    Object.values(state.logs).some(log =>
      (log.lessonId && log.lessonId !== first.pages?.[0]?.id) || log.notes || log.evidence ||
      log.project || log.exam || log.barrier || log.checked || log.submitted ||
      Object.values(log.answers).some(attempts => attempts.length) ||
      Object.values(log.drafts).some(Boolean) || Object.values(log.hints).some(Boolean) ||
      Object.values(log.cases ?? {}).some(attempt => Object.keys(attempt).length)))
  return { owner:null, revision:0, dirty }
}

function validCheckpoint(value) {
  return value && typeof value.owner === "string" && value.owner.length > 0 &&
    Number.isSafeInteger(value.revision) && value.revision >= 0
}

export function syncAction(local, remote, state) {
  if (!validCheckpoint(remote) || (remote.revision === 0 ? remote.state !== null : !remote.state))
    throw new Error("Invalid checkpoint")
  if (local.owner && remote.owner !== local.owner) return "account"
  if (remote.state && JSON.stringify(state) === JSON.stringify(remote.state)) return "same"
  if (remote.revision < local.revision || (local.dirty && remote.revision !== local.revision))
    return "conflict"
  if (local.dirty) return "upload"
  if (remote.revision > local.revision) return "download"
  return "same"
}

async function exchange(r, body) {
  const response = await fetch("/api/progress/" + r.course.id, {
    method:body ? "PUT" : "GET", credentials:"same-origin", redirect:"error", cache:"no-store",
    referrerPolicy:"same-origin", signal:AbortSignal.timeout(15000),
    ...(body && { body, headers:{"Content-Type":"application/json"}, keepalive:new Blob([body]).size < 60000 }),
  })
  if (body && response.status === 409) return null
  if (!response.ok) throw new Error("Sync unavailable")
  return response.json()
}

function adopt(r, remote) {
  const s = r.sync
  Object.assign(s, {owner:remote.owner, revision:remote.revision, dirty:false, conflict:null})
  if (!storeProgress(r, remote.state)) return
  if (r === record) route()
  else if (!record) $("main").innerHTML = courseList(records)
}

async function syncProgress(r, refresh = true) {
  const s = r.sync
  if (r.blocked || !s || s.observing || s.conflict || s.account) return
  clearTimeout(s.timer)
  if (s.busy) {
    if (refresh) s.refresh = true
    return
  }
  if (!refresh && !s.dirty) return
  s.busy = true
  s.offline = false
  showSync()
  try {
    if (refresh || !s.owner) {
      const remote = await exchange(r)
      if (r.blocked) return
      if (remote.state !== null) {
        remote.state = restore(r.course, JSON.stringify(remote.state))
        delete remote.state._sync
      }
      const action = syncAction(s, remote, r.state)
      if (action === "account") { s.account = true; return }
      if (action === "conflict") { s.conflict = remote; return }
      if (action === "download") return adopt(r, remote)
      s.owner = remote.owner
      if (action === "same") {
        if (s.dirty || s.revision !== remote.revision) {
          s.dirty = false
          s.revision = remote.revision
          storeProgress(r)
        }
        return
      }
    }
    const before = r.raw
    const {owner,revision} = s
    const reply = await exchange(r, JSON.stringify({owner,revision,state:r.state}))
    if (r.blocked) return
    if (reply === null) { s.refresh = true; return }
    if (reply.owner !== owner || reply.revision !== revision + 1) throw new Error("Unconfirmed save")
    s.revision = reply.revision
    // An edit made while this request was in flight still needs its own save.
    s.dirty = r.raw !== before
    storeProgress(r)
  } catch {
    s.offline = true
  } finally {
    s.busy = false
    s.checked = true
    showSync()
    clearTimeout(s.timer)
    if (!r.blocked && !s.conflict && !s.account) {
      const again = s.refresh
      s.refresh = false
      if (s.offline) s.timer = setTimeout(() => syncProgress(r), 30000)
      else if (again || s.dirty) s.timer = setTimeout(() => syncProgress(r, again), 350)
    }
  }
}

function showSync() {
  const visible = record ? [record] : records
  const syncing = visible.filter(r => r.sync)
  let status = "Progress stays in this browser."
  if (visible.some(r => r.blocked)) status = "Saving paused. Export your progress."
  else if (syncing.length) {
    if (syncing.some(r => r.sync.account || r.sync.conflict)) status = "Sync paused."
    else if (syncing.some(r => r.sync.offline)) status = "Saved on this device."
    else if (syncing.some(r => r.sync.observing)) status = "Waiting for the editing tab."
    else if (syncing.some(r => r.sync.dirty)) status = "Saving changes…"
    else if (syncing.some(r => !r.sync.checked || r.sync.busy)) status = "Checking for saved progress…"
    else status = syncing.length === visible.length ? "Synced across devices." : "Sync is on for selected courses."
  }
  $("saved").textContent = status
  if ($("syncStatus")) $("syncStatus").textContent = status
  const alerts = syncing.filter(r => !r.blocked).map(r => {
    const {account,conflict,offline} = r.sync
    const label = visible.length > 1 ? esc(r.course.title) + " · " : ""
    const button = (action, text) => `<button class="text" data-sync="${action}" data-id="${r.course.id}">${text}</button>`
    if (account) return `<p>${label}This copy belongs to another sign-in. Return to that account to sync.</p>`
    if (conflict) return `<p>${label}You have two versions of your progress. ${button("compare","Compare copies")}</p>`
    if (offline) return `<p>${label}Couldn’t sync. Your work stays here. ${button("retry","Retry")} or reopen Study to sign in again.</p>`
    return ""
  }).join("")
  if ($("syncAlert").innerHTML !== alerts) $("syncAlert").innerHTML = alerts
  $("syncAlert").hidden = !alerts
}

function syncTools(r) {
  let previous
  try { previous = localStorage.getItem(r.key + ".previous") } catch {}
  return `<p id="syncStatus" role="status">${esc($("saved").textContent)}</p>
    <p>Study keeps your place, answers, notes and reviews in this browser and on your private server.
    Wait for “Synced across devices” before switching. Downloaded course files keep separate progress.</p>
    ${r.blocked || r.sync.account ? "" :
      `<button data-sync="${r.sync.conflict ? "compare" : "retry"}" data-id="${r.course.id}">${r.sync.conflict ? "Compare copies" : "Sync now"}</button>`}
    ${!r.blocked && previous ?
      `<button data-sync="previous" data-id="${r.course.id}">Export last replaced copy</button>` : ""}`
}

function syncButton(button) {
  const r = records.find(r => r.course.id === button.dataset.id)
  if (!r?.sync || r.blocked) return
  const action = button.dataset.sync
  if (action === "retry") {
    r.sync.observing = false
    return syncProgress(r)
  }
  if (action === "previous") {
    try { exportProgress(restore(r.course, localStorage.getItem(r.key + ".previous")), r.course.id + ".previous") }
    catch { $("status").textContent = "The previous copy could not be read. Your current progress is unchanged." }
    return
  }
  const s = r.sync, other = s.conflict
  if (!other) return
  if (action === "compare") {
    const copy = (id, name, data) => {
      const attempts = Object.values(data.logs).flatMap(log => Object.values(log.answers))
        .reduce((total,answers) => total + answers.length, 0)
      return `<h3>${name}</h3><p>${esc(coursePlace(r.course,data))} · ${attempts} ${attempts === 1 ? "attempt" : "attempts"}</p>
        <div class="actions"><button data-sync="${id}" data-id="${r.course.id}">Use ${name.toLowerCase()}</button>
        <button data-sync="export-${id}" data-id="${r.course.id}">Export ${name.toLowerCase()}</button></div>`
    }
    return modal("Choose your progress", `<p>Both copies changed. Choose one to use across devices. Study keeps the other here under “Export last replaced copy”. Export both before choosing if you want to keep them separately.</p>
      ${copy("local", "This device", r.state)}${other.state ? copy("server", "Synced copy", other.state) : ""}`)
  }
  if (action.startsWith("export-"))
    return exportProgress(action === "export-local" ? r.state : other.state, r.course.id + "." + action.slice(7))
  if (action !== "server" && action !== "local") return
  $("panel").close()
  const previous = action === "server" ? r.state : other.state
  try {
    if (previous) localStorage.setItem(r.key + ".previous", JSON.stringify(previous))
  } catch { return warn("There isn’t room for a backup. Both copies are unchanged. Export them before freeing space.") }
  if (action === "server") adopt(r, other)
  else {
    Object.assign(s, {owner:other.owner, revision:other.revision, dirty:true, conflict:null})
    storeProgress(r)
  }
  syncProgress(r)
}

function watchProgress() {
  const refresh = () => records.forEach(r => syncProgress(r))
  const flush = () => records.forEach(r => { if (r.sync?.dirty) syncProgress(r, false) })
  window.addEventListener("online", refresh)
  window.addEventListener("focus", refresh)
  window.addEventListener("pageshow", event => { if (event.persisted) refresh() })
  window.addEventListener("pagehide", flush)
  document.addEventListener("visibilitychange", () => document.hidden ? flush() : refresh())
  refresh()
}
