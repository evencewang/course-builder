let activeCase

function caseRecord(problem, attempt) {
  return `<details><summary>My submitted work and the marking guide</summary>
    <p>${esc(problem.prompt)}</p>
    ${problem.target ? `<p>${esc(problem.target)} · ${esc(attempt.value)} (reference ${problem.answer})</p>` : ""}
    <p class="preserve">${esc(attempt.reply)}</p>
    <ul>${problem.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
    ${attempt.revealed ? `<p>${esc(problem.repair)}</p><p class="preserve">${esc(attempt.revision)}</p>
      <p>${esc(problem.check)}</p><p class="preserve">${esc(attempt.followup)}</p>` : ""}
    </details>`
}

function caseActivity(u, later) {
  const problem = u.cases[later ? 1 : 0]
  const records = unitLog(u).cases ??= {}
  const a = records[problem.key] ??= {}
  activeCase = { problem, a }
  const title = later ? "Choose a method" : "Independent case"
  const instruction = "Close your notes and work without hints. Show how you decided and how you checked."
  const input = (key, label) => `<label for="case-${key}">${label}</label>
    <textarea rows="5" id="case-${key}" data-case="${key}">${esc(a[key])}</textarea>`
  let body
  if (!a.submittedAt) {
    body = `<p>${instruction}</p><p><strong>${esc(problem.prompt)}</strong></p>
      <form id="caseForm">
      ${problem.target ? `<label for="case-value">${esc(problem.target)} (number or fraction${problem.tolerance ? " ±" + problem.tolerance : ""})</label>
        <input type="text" id="case-value" data-case="value" autocomplete="off" value="${esc(a.value)}">` : ""}
      ${input("reply", "My reasoning and decision")}
      <button class="primary">Submit and compare</button></form>`
  } else {
    const wrong = problem.target && !grade(problem, a.value)
    body = `<p>${esc(problem.prompt)}</p>
      ${problem.target ? `<p><strong>${wrong ? "Check the calculation" : "Number correct"}</strong> · Your answer ${esc(a.value)} · Reference ${problem.answer}</p>` : ""}
      <p class="preserve">${esc(a.reply)}</p>
      <h3>Did your first attempt cover each point?</h3>
      <ul>${problem.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>`
    if (a.correct === undefined) {
      body += `<div class="actions"><button data-mark-case="miss">Missed a step or used help</button>
        <button class="primary" data-mark-case="pass">Met all criteria unaided</button></div>`
    } else if (!a.revealed) {
      body += `<h3>Try a changed case</h3><p>${esc(problem.repair)}</p>
        ${input("revision", "My new solution")}<button id="repair" class="primary">Check this solution</button>`
    } else {
      body += `<h3>${esc(problem.repair)}</h3><p class="preserve">${esc(a.revision)}</p>
        <p>${esc(problem.check)}</p>
        <p>If you missed this too, leave it open. Return after practice and use a new example that someone else or your own test can check.</p>
        ${input("followup", "Further independent work, if needed")}
        <button class="primary" data-mark-case="repaired">I verified a fresh solution unaided</button>`
    }
  }
  return `<section id="case" tabindex="-1"><h2>${title}</h2>${body}<p id="caseError" role="alert"></p></section>`
}

function progressCases() {
  const { first, later, due, revisited } = caseStatus(unit, log)
  if (!due) return caseActivity(unit, false)
  return `<h2>Independent case · ${first.correct ? "met on first attempt" : "repaired"}</h2>
    ${caseRecord(unit.cases[0], first)}
    ${revisited ? `<h3>Later case · ${later.correct ? "met on first attempt" : "repaired"}</h3>
      ${caseRecord(unit.cases[1], later)}`
    : `<p>${Date.now() >= due ? "A fresh problem is ready in Review." :
      "A fresh problem will appear in Review on " + esc(new Date(due).toLocaleString()) + ". Continue studying while you wait."}</p>`}`
}

function updateCase(action) {
  const { problem, a } = activeCase
  try {
    if (action === "submit") submitCase(problem, a, Date.now())
    if (action === "miss") a.correct = false
    if (action === "repair") {
      if (!a.revision?.trim()) throw new Error("Write your new solution before checking it.")
      a.revealed = true
    }
    if (action === "pass" || action === "repaired") {
      a.correct = action === "pass"
      a.passedAt = Date.now()
    }
  } catch (error) {
    $("caseError").textContent = error.message
    return
  }
  const leavingReview = view === "review" && a.passedAt
  show(view, false)
  if (leavingReview) {
    $("main").insertAdjacentHTML("afterbegin", `<p class="opening" role="status">Later case recorded${a.correct ? " on the first attempt" : " after repair"}.</p>`)
  }
  const focus = $("case") ?? $("main")
  focus.focus({ preventScroll: true })
  focus.scrollIntoView({ block: "start" })
}
