export function bounds(frames) {
  const x = [], y = [0]
  for (const frame of frames) {
    if (frame.bars) {
      for (const [, value] of frame.bars) y.push(value)
    } else {
      for (const series of frame.series) {
        for (const [a, b] of series.points) { x.push(a); y.push(b) }
      }
    }
  }
  function extent(values) {
    const low = values.reduce((a, b) => Math.min(a, b)), high = values.reduce((a, b) => Math.max(a, b))
    return low === high ? [low - 1, high + 1] : [low, high]
  }
  return { x: x.length ? extent(x) : null, y: extent(y) }
}

export function ticks(low, high) {
  const span = high - low
  const divisions = Number.isInteger(low) && Number.isInteger(high)
    ? [4, 5, 6, 3, 2].find(d => span % d === 0) ?? 4 : 4
  const step = span / divisions
  const decimals = Math.min(12, Math.max(2, 1 - Math.floor(Math.log10(step))))
  return Array.from({ length: divisions + 1 }, (_, i) => {
    const value = low + i * step
    return [value, Number(value.toFixed(decimals))]
  })
}

function chart(frame, range, axes) {
  const [min, max] = range.y
  const height = n => (n - min) / (max - min)
  if (frame.bars) {
    const base = height(0)
    return `<div class="bars">${frame.bars.map(([label, value]) => {
      const p = height(value)
      return `<div class="row"><span>${esc(label)}</span>
        <div aria-hidden="true"><b style="left:${100 * Math.min(base, p)}%;width:${100 * Math.abs(base - p)}%"></b>
        <i style="left:${100 * base}%"></i></div><strong>${value}</strong></div>`
    }).join("")}</div>`
  }
  const [left, right] = range.x
  const x = n => 65 + 510 * (n - left) / (right - left)
  const h = left === min && right === max ? 510 : 225
  const y = n => 25 + h * (1 - height(n))
  const grid = ticks(min, max).map(([b, label]) =>
    `<line x1="65" y1="${y(b)}" x2="575" y2="${y(b)}" stroke="var(--rule)"/>
      <text x="55" y="${y(b) + 5}" text-anchor="end">${label}</text>`
  ).join("") + ticks(left, right).map(([a, label]) =>
    `<text x="${x(a)}" y="${h + 54}" text-anchor="middle">${label}</text>`
  ).join("")
  const layers = frame.series.map((s, i) => {
    const color = i === 0 ? "var(--accent)" : "var(--series)"
    if (s.type === "line") {
      return `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${i ? "8 5" : "none"}"
         points="${s.points.map(([a, b]) => x(a) + "," + y(b)).join(" ")}"/>`
    }
    return s.points.map(([a, b]) => i === 0
      ? `<circle cx="${x(a)}" cy="${y(b)}" r="5" fill="${color}"/>`
      : `<rect x="${x(a)-5}" y="${y(b)-5}" width="10" height="10" fill="${color}"/>`).join("")
  }).join("")
  const names = frame.series.map((s, i) => `<span class="series s${i}">${s.type === "line" ? (i ? "╍" : "━") : (i ? "■" : "●")} ${esc(s.name)}</span>`)
  return `<p class="axis">${esc(axes[1])}</p>
    <svg viewBox="0 0 620 ${h + 68}" role="img" aria-label="${esc(axes[1])} by ${esc(axes[0])}. Values follow in the data table.">
      ${grid}<line x1="65" y1="${y(0)}" x2="575" y2="${y(0)}" stroke="var(--axis)"/>${layers}
    </svg>
    <p class="axis centered">${esc(axes[0])}</p><div class="legend">${names.join("")}</div>
    <details><summary>See the values</summary><table><thead><tr><th>Series</th><th>${esc(axes[0])}</th><th>${esc(axes[1])}</th></tr></thead>
     <tbody>${frame.series.map(s => s.points.map(([a, b]) =>
       `<tr><td>${esc(s.name)}</td><td>${a}</td><td>${b}</td></tr>`).join("")).join("")}</tbody></table></details>`
}

function traceTable(columns, rows, previous = []) {
  return `<table><thead><tr>${columns.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r, i) => `<tr>${r.map((cell, j) =>
      `<td${previous[i] && cell !== previous[i][j] ? ' class="changed"' : ""}>${esc(cell)}</td>`
    ).join("")}</tr>`).join("")}</tbody></table>`
}

function timeline(events, measure, frames) {
  const length = items => items.reduce((n, [, duration]) => n + duration, 0)
  const total = length(events)
  const longest = Math.max(...frames.map(f => length(f.events)))
  const types = [...new Set(events.map(([name]) => name))]
  return `<div class="timeline">${events.map(([name, duration]) =>
    `<div class="band${types.indexOf(name) % 3}" style="width:${100 * duration / longest}%">
      <span>${esc(name)}</span>${duration} ${esc(measure)}</div>`).join("")}</div>
    <p class="elapsed">${events.map(e => e[1]).join(" + ")} = <strong>${total} ${esc(measure)}</strong></p>`
}

function mountExplorer(visual, host = $("explorer"), prefix = "") {
  const { frames, title, prompt, control, hint, axes, columns, goal, compare } = visual
  const range = columns || frames[0].events ? null : bounds(frames)
  const settings = compare ? [...new Set(frames.map(f => f.setting))] : []
  const groups = compare ? settings.map(s => frames.filter(f => f.setting === s)) : [frames]
  const part = id => $(prefix + id)
  host.className = "explorer"
  host.innerHTML = `<p class="eyebrow">Interactive example</p><h2>${esc(title)}</h2><p>${esc(prompt)}</p>
    <div class="plot" id="${prefix}plot"></div>
    ${compare ? `<label class="comparison">${esc(compare)}
      <select id="${prefix}compare">${settings.map(s => `<option>${esc(s)}</option>`).join("")}</select></label>` : ""}
    <label for="${prefix}step">${esc(control)} <output for="${prefix}step" id="${prefix}stepLabel"></output></label>
    <div class="slider">
      <button id="${prefix}back" aria-label="Previous setting">−</button>
      <input type="range" id="${prefix}step" min="0" max="${groups[0].length - 1}" step="1" value="0">
      <button id="${prefix}forward" aria-label="Next setting">+</button>
    </div>
    <div aria-live="polite"><p class="reading" id="${prefix}reading"></p><p id="${prefix}reason"></p></div>
    ${goal ? `<div class="target"><strong>Your challenge</strong><p>${esc(goal)}</p>
      <button id="${prefix}testSetting">Test this setting</button><p role="status" id="${prefix}target"></p></div>` : ""}
    <details><summary>Hint</summary><p>${esc(hint)}</p></details>`
  const input = part("step"), plot = part("plot")
  const choice = part("compare")
  const selected = () => groups[choice?.selectedIndex ?? 0][Number(input.value)]
  let previous
  function draw() {
    const i = Number(input.value)
    const frame = selected()
    const tableOpen = plot.querySelector("details")?.open
    plot.innerHTML = columns ? traceTable(columns, frame.rows, previous)
      : frame.events ? timeline(frame.events, visual.measure, frames) : chart(frame, range, axes)
    previous = frame.rows
    if (tableOpen) plot.querySelector("details").open = true
    part("stepLabel").textContent = frame.label
    input.setAttribute("aria-valuetext", frame.label)
    part("reading").textContent = frame.reading
    part("reason").textContent = frame.reason
    part("back").disabled = i === 0
    part("forward").disabled = i === groups[0].length - 1
    if (goal) part("target").textContent = ""
  }
  input.oninput = draw
  if (choice) choice.onchange = draw
  part("back").onclick = () => { input.stepDown(); draw() }
  part("forward").onclick = () => { input.stepUp(); draw() }
  if (goal) part("testSetting").onclick = () => {
    const frame = selected()
    const label = compare ? frame.setting + " · " + frame.label : frame.label
    part("target").textContent = frame.hit ? `✓ Target met at ${label}.` : `Try a different setting. ${hint}`
  }
  draw()
}
