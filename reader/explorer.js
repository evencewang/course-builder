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
  const decimals = Math.min(12, Math.max(0, 1 - Math.floor(Math.log10(step))))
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
    `<line x1="65" y1="${y(b)}" x2="575" y2="${y(b)}" stroke="#ccdcd5"/>
      <text x="55" y="${y(b) + 5}" text-anchor="end">${label}</text>`
  ).join("") + ticks(left, right).map(([a, label]) =>
    `<text x="${x(a)}" y="${h + 54}" text-anchor="middle">${label}</text>`
  ).join("")
  const layers = frame.series.map((s, i) => {
    const color = i === 0 ? "#00634f" : "#473962"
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
      ${grid}<line x1="65" y1="${y(0)}" x2="575" y2="${y(0)}" stroke="#50917d"/>${layers}
    </svg>
    <p class="axis centered">${esc(axes[0])}</p><div class="legend">${names.join("")}</div>
    <details><summary>See the values</summary><table><thead><tr><th>Series</th><th>${esc(axes[0])}</th><th>${esc(axes[1])}</th></tr></thead>
     <tbody>${frame.series.map(s => s.points.map(([a, b]) =>
       `<tr><td>${esc(s.name)}</td><td>${a}</td><td>${b}</td></tr>`).join("")).join("")}</tbody></table></details>`
}

function mountExplorer(visual) {
  const { frames, title, prompt, control, hint, axes } = visual
  const range = bounds(frames)
  const host = $("explorer")
  host.innerHTML = `<h2>${esc(title)}</h2><p>${esc(prompt)}</p>
    <div id="plot"></div>
    <label for="step">${esc(control)} <output for="step" id="stepLabel"></output></label>
    <div class="slider">
      <button id="back" aria-label="Previous setting">−</button>
      <input type="range" id="step" min="0" max="${frames.length - 1}" step="1" value="0">
      <button id="forward" aria-label="Next setting">+</button>
    </div>
    <div aria-live="polite"><p id="reading"></p><p id="reason"></p></div>
    <details><summary>Hint</summary><p>${esc(hint)}</p></details>`
  const input = $("step")
  function draw() {
    const i = Number(input.value)
    const frame = frames[i]
    const tableOpen = $("plot").querySelector("details")?.open
    $("plot").innerHTML = chart(frame, range, axes)
    if (tableOpen) $("plot").querySelector("details").open = true
    $("stepLabel").textContent = frame.label
    input.setAttribute("aria-valuetext", frame.label)
    $("reading").textContent = frame.reading
    $("reason").textContent = frame.reason
    $("back").disabled = i === 0
    $("forward").disabled = i === frames.length - 1
  }
  input.oninput = draw
  $("back").onclick = () => { input.stepDown(); draw() }
  $("forward").onclick = () => { input.stepUp(); draw() }
  draw()
}
