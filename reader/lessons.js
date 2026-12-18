function currentLesson() {
  return unit.pages?.find(p => p.id === log.lessonId) ?? unit.pages?.[0]
}

let lessonIndex
function findLesson() {
  const page = currentLesson()
  modal("Find a lesson", `<label for="lookup">Search across all units</label>
    <input id="lookup" type="search" autocomplete="off" placeholder="A concept, phrase or lesson title">
    <p class="muted" role="status" id="found"></p><div id="matches"></div>`)
  const input = $("lookup")
  input.oninput = () => {
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    if (!words.length) {
      $("found").textContent = page ? "In this unit · " + unit.title : "Enter a topic to search the lessons."
      $("matches").innerHTML = page ? lessonList(unit, log) : ""
      return
    }
    // Index only taught material. Tests, answer explanations and the learner's notes stay out.
    lessonIndex ??= units.flatMap((u, i) => (u.pages ?? []).map((p, j) => {
      const temp = document.createElement("template")
      temp.innerHTML = p.html
      const title = p.title.toLowerCase()
      return { title, text: title + " " + temp.content.textContent.toLowerCase(), i, j }
    }))
    const matches = lessonIndex.filter(p => words.every(s => p.text.includes(s)))
    const relevance = p => words.filter(s => p.title.includes(s)).length
    matches.sort((a,b) => relevance(b) - relevance(a))
    $("found").textContent = matches.length ? `${matches.length} lesson${matches.length === 1 ? "" : "s"}`
      : "No matches. Try a shorter phrase or a different word."
    $("matches").innerHTML = matches.map(({i,j}) => {
      const p = units[i].pages[j]
      return `<button class="foundLesson" data-go="${i}" data-lesson="${p.id}">
        <small>Unit ${i+1} · Lesson ${j+1}</small>${esc(p.title)}</button>`
    }).join("")
  }
  input.oninput()
  input.focus()
}

function lessonList(u, record) {
  const current = currentLesson()
  return `<ol class="lessonList">${u.pages.map((p, i) => {
    const count = solved(p, record)
    const status = count === p.checks.length ? "done" : count ? "started" : ""
    return `<li><button data-page="${i}" class="${status}" ${p === current && view === "lesson" ? 'aria-current="step"' : ""}>
      <span>${status === "done" ? "✓" : String(i + 1).padStart(2, "0")}</span>${esc(p.title)}
      <small class="sr">${count} of ${p.checks.length} practice problems solved</small></button></li>`
  }).join("")}</ol>`
}

function stepMeter() {
  const page = currentLesson()
  return unit.pages.map((p, i) => {
    const count = solved(p, log)
    const label = `Lesson ${i + 1}. ${esc(p.title)}. ${count} of ${p.checks.length} solved.`
    return `<button data-page="${i}" title="${label}" aria-label="${label}" ${p === page ? 'aria-current="step"' : ""}
      class="${count === p.checks.length ? "done" : count ? "started" : ""}"></button>`
  }).join("")
}

function lessonBody() {
  const page = currentLesson()
  const i = unit.pages.indexOf(page)
  const after = unit.pages[i + 1]
  const notes = i ? log.drafts["notes-" + page.id] : log.notes
  const first = !i ? `<p>${esc(unit.opening)}</p>` : ""
  const notebook = `<details class="notebook" ${notes && !i ? "open" : ""}>
    <summary>${i ? "Lesson notes" : "Opening question and notes"}</summary>${first}
    <label class="sr" for="notes">Private notes for this lesson</label>
    <textarea id="notes" ${i ? "data-memo" : 'data-field="notes"'} rows="3" placeholder="What do you expect to happen? Where do you get stuck?">${esc(notes)}</textarea>
    <button class="text" id="coach">Prepare a tutor prompt</button></details>`
  const prev = i ? `<button data-page="${i - 1}" aria-label="Previous lesson">← Back</button>` : ""
  return `<div class="lessonHeading">
    <span class="eyebrow">Unit ${units.indexOf(unit) + 1} <span aria-hidden="true">/</span> Lesson ${i + 1} of ${unit.pages.length}</span>
    <button class="text" id="outline">Find a lesson</button></div>
    <nav aria-label="Lesson progress" id="steps">${stepMeter()}</nav>
    <h1>${esc(page.title)}</h1>${i ? "" : notebook}
    <article class="chapter">${page.html}</article>
    ${i ? notebook : ""}${unit.lab ? labDetails() : ""}
    ${!after && unit.sources ? `<details class="sources"><summary>Optional sources</summary>${unit.sources}</details>` : ""}
    <p class="muted" id="stepStatus" role="status"></p>
    <nav class="turnPage" aria-label="Lesson navigation">${prev}
      ${after ? `<button class="primary" data-page="${i + 1}">Next · ${esc(after.title)} →</button>` : next("quiz", "Take the unit quiz")}</nav>`
}

function showPracticeCount() {
  const page = currentLesson()
  const count = solved(page, log)
  $("stepStatus").textContent = `${count} of ${page.checks.length} solved here. ${count === page.checks.length
    ? "All practice problems solved." : "Practice is separate from your quiz score."}`
}

function startLesson() {
  const page = currentLesson()
  log.lessonId = page.id
  for (const host of $("main").querySelectorAll("[data-check]")) mountCheck(host, page.checks[host.dataset.check])
  for (const host of $("main").querySelectorAll("[data-explore]")) {
    mountExplorer(page.experiments[host.dataset.explore], host, "example" + host.dataset.explore + "-")
  }
  showPracticeCount()
}

function choicesMarkup(q, reply) {
  if (q.choices) return q.choices.map((text,i) => `<label class="choice">
    <input type="radio" name="pick" value="${i}" ${text === reply ? "checked" : ""}>${esc(text)}</label>`).join("")
  if (!q.order && !q.pairs) return `<label class="numberInput">Number or fraction${q.tolerance ? " (±" + q.tolerance + ")" : ""}
    <input type="text" name="value" autocomplete="off" spellcheck="false" value="${esc(reply)}" placeholder="Your answer"></label>`
  const indices = shuffledIndices(q)
  const picked = positions(q, reply)
  if (q.order) {
    const remaining = indices.filter(i => !picked.includes(i))
    return `<p class="muted">Choose steps in order. Select a placed step to put it back.</p>
      <div class="arranged">${picked.map((i,j) => `<button type="button" data-pick="${i}">
        <b>${j + 1}</b>${esc(q.order[i])}<span aria-label="Remove">↩</span></button>`).join("")}</div>
      <div class="pool">${remaining.map(i => `<button type="button" data-pick="${i}">${esc(q.order[i])}</button>`).join("")}</div>`
  }
  const letter = i => String.fromCharCode(65 + i)
  return `<ol type="A" class="bank">${indices.map(i => `<li>${esc(q.pairs[i][1])}</li>`).join("")}</ol>
    <p class="muted">Match each row to a letter. Use each letter once.</p>
    ${q.pairs.map(([left], row) => `<fieldset class="match"><legend>${esc(left)}</legend>
      <div>${indices.map((i,j) => `<label><input type="radio" name="pair${row}" data-row="${row}" value="${i}" ${picked[row] === i ? "checked" : ""}>
      <span>${letter(j)}</span><span class="sr">${esc(q.pairs[i][1])}</span></label>`).join("")}</div>
    </fieldset>`).join("")}`
}

function worked(q) {
  const answer = q.order ? `<ol>${q.order.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`
    : q.pairs ? `<ul>${q.pairs.map(([a,b]) => `<li>${esc(a)} → ${esc(b)}</li>`).join("")}</ul>`
    : `<p><strong>${esc(q.answer)}</strong></p>`
  return answer + `<p>${esc(q.why)}</p>`
}

function mountCheck(host, q) {
  const { key } = q
  const history = log.answers[key] ??= []
  const type = q.pairs ? "Make a match" : q.order ? "Put it in order" : q.choices ? "Choose a response" : "Try the calculation"
  const id = "practice" + host.dataset.check
  const latest = () => history.at(-1)
  const reply = () => log.drafts[key] ?? latest()?.reply ?? ""
  host.className = "practice"
  host.innerHTML = `<div class="eyebrow">${type}</div><p class="task" id="${id}">${esc(q.prompt)}</p>
    <form aria-labelledby="${id}"></form><div class="result" role="status" tabindex="-1"></div>`
  const form = host.querySelector("form")
  const result = host.querySelector(".result")
  function draw() {
    const item = latest()
    const submitted = item && !Object.hasOwn(log.drafts,key)
    const done = submitted && item.correct
    host.classList.toggle("solved", Boolean(done))
    if (done) {
      form.innerHTML = ""
      const label = item.help ? "Solved with help" : history.length === 1 ? "Correct on your first try" : "Correct"
      result.innerHTML = `<strong class="verdict">✓ ${label}</strong>${worked(q)}
        <button class="text" data-retry>Try again</button>`
      return
    }
    const hinted = log.hints[key]
    form.innerHTML = `<fieldset aria-labelledby="${id}">${choicesMarkup(q,reply())}</fieldset>
      <div class="actions"><button class="primary">Check</button>
        <button type="button" data-tip ${hinted ? "disabled" : ""}>Hint</button></div>
      <p class="clue" role="status" ${hinted ? "" : "hidden"}>${esc(q.hint)}</p>`
    result.innerHTML = ""
    if (submitted) {
      const {cue} = checkReply(q,item.reply)
      result.innerHTML = `<p><strong>Try another step.</strong> ${esc(cue)}</p>
        <details><summary>See the worked answer</summary>${worked(q)}</details>`
      result.querySelector("details").ontoggle = e => {
        if (e.target.open) { log.hints[key] = true; save() }
      }
    }
  }
  function update(value) {
    log.drafts[key] = value
    result.innerHTML = ""
    save()
  }
  form.oninput = e => {
    const input = e.target
    if (input.dataset.row !== undefined) {
      const picked = positions(q,reply())
      picked[Number(input.dataset.row)] = Number(input.value)
      update(picked.join(","))
    } else update(q.choices ? q.choices[Number(input.value)] : input.value)
  }
  host.onclick = e => {
    const b = e.target.closest("button")
    if (!b) return
    if (b.hasAttribute("data-tip")) {
      log.hints[key] = true
      form.querySelector(".clue").hidden = false
      b.disabled = true
      save()
    } else if (b.dataset.pick !== undefined) {
      const n = Number(b.dataset.pick), picked = positions(q,reply())
      update((picked.includes(n) ? picked.filter(i => i !== n) : [...picked,n]).join(","))
      draw()
      const target = form.querySelector(".pool button") ?? form.querySelector(".primary")
      target.focus({preventScroll:true})
    } else if (b.hasAttribute("data-retry")) {
      update("")
      draw()
      form.querySelector("input,button").focus({preventScroll:true})
    }
  }
  form.onsubmit = e => {
    e.preventDefault()
    const value = reply()
    try {
      const { correct } = checkReply(q,value)
      history.push({ reply:value, correct, help:Boolean(log.hints[key]) })
      delete log.drafts[key]
      delete log.hints[key]
      draw()
      save()
      if (correct) {
        $("steps").innerHTML = stepMeter()
        showPracticeCount()
        nav()
      }
    } catch (error) { result.textContent = error.message }
    result.focus({ preventScroll:true })
    result.scrollIntoView({ block:"nearest" })
  }
  draw()
}
