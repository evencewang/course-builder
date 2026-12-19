export function coursePlace(course, state) {
  const index = course.units.findIndex(u => u.id === state.current)
  if (index < 0) return ""
  const u = course.units[index]
  const activity = { guide:"Course guide", quiz:"Quiz", workshop:"Workshop", project:"Project", exam:"Test", finish:"Check progress" }
  const label = Object.hasOwn(activity, state.view) && activity[state.view]
  if (label) return state.view === "guide" ? label : `Unit ${index + 1} · ${label}`
  const page = u.pages?.find(p => p.id === state.logs["unit-" + u.id]?.lessonId) ?? u.pages?.[0]
  return page ? `Unit ${index + 1}, lesson ${u.pages.indexOf(page) + 1} · ${page.title}` : `Unit ${index + 1} · ${u.title}`
}

function courseRecord(course) {
  const key = "course-builder.1." + course.id
  const record = { course, key, state:{ version:1, course:course.id, logs:{}, reviews:{} } }
  try {
    record.raw = localStorage.getItem(key)
    if (record.raw) record.state = restore(course, record.raw)
    if (course.syncOrigin && location.protocol === "https:" && location.origin === course.syncOrigin)
      record.sync = startSync(course, record.state)
    delete record.state._sync
  } catch { record.blocked = true }
  return record
}

function bookCover(index) {
  const curves = Array.from({ length:34 }, (_, i) => {
    return `<path d="M10 ${129 + 3*i} C58 ${135 + 2*i} 61 ${28 + 5*i} 111 ${57 + 2*i} S161 ${87 + i} 185 ${42 + i}"/>`
  })
  return `<svg class="cover" viewBox="0 0 168 224" fill="none" aria-hidden="true">
    <path fill="var(--cloth)" d="M0 0H168V224H0Z"/>
    <g stroke="var(--thread)" stroke-width=".8">${curves.join("")}</g>
    <circle cx="51" cy="53" r="17" fill="var(--foil)"/>
    <path stroke="var(--cloth)" fill="var(--cloth)" d="M0 0H13V224H0Z"/>
    <path stroke="var(--thread)" opacity=".4" d="M1 0V224M15 0V224M122 177H151"/>
    <path stroke="var(--binding)" stroke-width="3" d="M12 0V224"/>
    <text x="151" y="204" font-size="19" text-anchor="end" fill="var(--foil)">${String(index + 1).padStart(2,"0")}</text>
  </svg>`
}

function courseList(records) {
  return `<h1>My courses</h1><ul class="books">${records.map(({course,state}, i) => {
    const place = coursePlace(course, state)
    return `<li><a href="#course/${course.id}" aria-labelledby="book-${i} action-${i}">
      ${bookCover(i)}
      <div class="bookTitle">
        <h2 id="book-${i}">${esc(course.title)}</h2>
        <p class="pace">${esc(course.pace)}</p>
      </div>
      <p class="synopsis">${esc(course.goal)}</p>
      <div class="resume">
        <span class="primary" id="action-${i}">${place ? "Continue" : "Start course"} <span aria-hidden="true">→</span></span>
        ${place ? `<span class="place">${esc(place)}</span>` : ""}
      </div>
    </a></li>`
  }).join("")}</ul>`
}

function setTheme(mode) {
  const dark = mode !== "light"
  document.documentElement.dataset.theme = dark ? "dark" : "light"
  const label = dark ? "Light mode" : "Dark mode"
  $("theme").querySelector("span").textContent = label
  $("theme").setAttribute("aria-label", "Switch to " + label.toLowerCase())
  $("theme").title = $("theme").getAttribute("aria-label")
}
