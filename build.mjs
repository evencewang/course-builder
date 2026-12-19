import { readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import MarkdownIt from "markdown-it"
import { katex } from "@mdit/plugin-katex"

const md = new MarkdownIt({ html: false })
  .use(katex, { output: "mathml", trust: false, throwOnError: true, maxSize: 20 })

md.validateLink = url => /^https?:\/\//i.test(url) || /^[a-zA-Z0-9._/-]+\.(md(#[a-z0-9-]+)?|py|png|jpe?g|webp)$/i.test(url)
const renderImage = md.renderer.rules.image
md.renderer.rules.image = (tokens, index, options, env, renderer) => {
  const token = tokens[index]
  const src = token.attrGet("src")
  requireValue(text(token.content) && /^[a-zA-Z0-9._/-]+\.(png|jpe?g|webp)$/i.test(src),
    "Use a course-local PNG, JPEG or WebP with descriptive alt text")
  const path = join(dirname(env.file), src)
  const bytes = readFileSync(env.local(path, extname(path)))
  const format = extname(path).slice(1).toLowerCase().replace(/^jpg$/, "jpeg")
  const signature = { png: "89504e470d0a1a0a", jpeg: "ffd8ff", webp: "52494646" }[format]
  requireValue(bytes.subarray(0, 8).toString("hex").startsWith(signature) &&
    (format !== "webp" || bytes.subarray(8, 12).toString() === "WEBP"), "Invalid image " + src)
  token.attrSet("src", "data:image/" + format + ";base64," + bytes.toString("base64"))
  return renderImage(tokens, index, options, env, renderer)
}
md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
  const token = tokens[index]
  const href = token.attrGet("href")
  if (/^https?:\/\//i.test(href)) {
    token.attrSet("target", "_blank")
    token.attrSet("rel", "noopener noreferrer")
  } else {
    const [path, anchor] = href.split("#")
    const target = join(dirname(env.file), path)
    const tabs = ["lesson", "workshop", "project", "exam"]
    const unit = env.units.findIndex(u => tabs.some(tab => u[tab] === target))
    if (unit >= 0) {
      token.attrSet("data-go", String(unit))
      token.attrSet("data-tab", tabs.find(tab => env.units[unit][tab] === target))
      if (anchor) {
        requireValue(env.units[unit].lesson === target, "Use fragments only for lesson pages")
        env.links.push({ unit, anchor, href })
        token.attrSet("data-lesson", anchor)
      }
      token.attrSet("href", "#main")
    } else if (href.endsWith(".py") && env.lab?.includes(target)) {
      token.attrSet("href", "#lab")
    } else throw new Error("Unknown internal link " + href)
  }
  return renderer.renderToken(tokens, index, options)
}

function requireValue(valid, message) {
  if (!valid) throw new Error(message)
}

const text = s => typeof s === "string" && s.trim() !== ""
const id = s => text(s) && /^[a-z0-9][a-z0-9-]{0,62}$/.test(s)
const fingerprint = data => createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 16)

function distinct(items, min = 2) {
  return Array.isArray(items) && items.length >= min && items.every(s => text(s) && s === s.trim())
    && new Set(items).size === items.length
}

function checkQuestion(q, name, inline = false) {
  requireValue(q && [q.prompt, q.hint, q.why].every(text), name + " needs prompt, hint and why")
  const modes = [q.choices, q.order, q.pairs].filter(v => v !== undefined)
  requireValue(modes.length <= 1, name + " mixes question types")
  if (q.choices !== undefined) {
    requireValue(distinct(q.choices) && q.choices.includes(q.answer),
      name + " needs distinct choices and an exact matching answer")
  } else if (q.order !== undefined || q.pairs !== undefined) {
    requireValue(inline && q.answer === undefined, name + " uses an ordered answer only allowed in practice")
    if (q.order !== undefined) requireValue(distinct(q.order, 3), name + " needs at least three distinct steps")
    else requireValue(Array.isArray(q.pairs) && q.pairs.length <= 26 && q.pairs.every(p => Array.isArray(p) && p.length === 2)
      && [0, 1].every(i => distinct(q.pairs.map(p => p[i]))), name + " needs distinct matching pairs")
  } else if (inline || q.answer !== undefined) {
    requireValue(Number.isFinite(q.answer), name + " needs a numeric answer")
  }
  if (q.tolerance !== undefined) {
    requireValue(Number.isFinite(q.answer) && Number.isFinite(q.tolerance) && q.tolerance >= 0,
      name + " needs a nonnegative numeric tolerance on a numeric question")
  }
  if (q.feedback !== undefined) {
    requireValue(q.choices && Array.isArray(q.feedback) && q.feedback.length === q.choices.length
      && q.feedback.every(text), name + " needs one feedback message per choice")
  }
  const fields = [q.prompt, q.choices, q.answer, q.tolerance]
  // Keep earlier quiz fingerprints unchanged when adding a guided version.
  q.key = inline ? "practice-" + fingerprint([...fields, q.order, q.pairs]) : fingerprint(fields)
}

function practice(data, file) {
  const { questions, cards, cases } = data
  requireValue(Array.isArray(questions) && questions.length, file + " needs questions")
  const used = new Set()
  for (const [i, q] of questions.entries()) {
    const name = file + " question " + (i + 1)
    checkQuestion(q, name)
    requireValue(!used.has(q.prompt), name + " repeats a prompt")
    used.add(q.prompt)
  }
  requireValue(Array.isArray(cards) && cards.length && cards.every(c => Array.isArray(c)
    && c.length === 2 && c.every(s => text(s) && !/[\t\r\n]/.test(s))),
  file + " needs one-line [front, back] cards")
  requireValue(new Set(cards.map(c => c[0])).size === cards.length, file + " repeats a card front")
  if (cases !== undefined) {
    requireValue(Array.isArray(cases) && cases.length === 2, file + " needs a pair of independent cases")
    for (const c of cases) {
      requireValue([c.prompt, c.repair, c.check].every(text) && Array.isArray(c.criteria)
        && c.criteria.length >= 2 && c.criteria.every(text), file + " needs case instructions, criteria and a repair with its check")
      requireValue(!used.has(c.prompt) && !used.has(c.repair) && c.prompt !== c.repair, file + " needs distinct cases")
      used.add(c.prompt)
      used.add(c.repair)
      if (c.answer !== undefined || c.target !== undefined || c.tolerance !== undefined) {
        requireValue(text(c.target) && Number.isFinite(c.answer)
          && (c.tolerance === undefined || (Number.isFinite(c.tolerance) && c.tolerance >= 0)),
        file + " needs a labeled numeric target, answer and valid tolerance")
      }
      c.key = fingerprint([cases[0] === c ? null : cases[0].key, c.prompt, c.target, c.answer, c.tolerance, c.repair])
    }
  }
  return { questions, cases, cards: cards.map(([front, back]) => ({ front, back, key: fingerprint(front) })) }
}

function validateVisual(data, file) {
  const { title, prompt, control, hint, frames, axes, columns, goal, compare } = data
  requireValue([title, prompt, control, hint].every(text) && Array.isArray(frames)
    && frames.length >= 2, file + " needs a title, prompt, control, hint and at least two frames")
  const bars = Array.isArray(frames[0].bars)
  const timeline = Array.isArray(frames[0].events)
  if (compare !== undefined) {
    requireValue(text(compare) && frames.every(f => text(f.setting)), file + " needs a comparison name and a setting per frame")
    const groups = [...Map.groupBy(frames, f => f.setting).values()]
    const labels = groups[0].map(f => f.label)
    requireValue(groups.length >= 2 && distinct(labels) && groups.every(group =>
      group.length === labels.length && group.every((f,i) => f.label === labels[i])),
    file + " needs the same distinct slider labels in order for each setting")
  }
  if (goal !== undefined) requireValue(text(goal) && frames.every(f => typeof f.hit === "boolean")
    && frames.some(f => f.hit) && frames.some(f => !f.hit), file + " needs reachable and missed settings for the goal")
  if (columns !== undefined) requireValue(distinct(columns), file + " needs distinct column labels")
  else if (timeline) requireValue(text(data.measure), file + " needs a unit for elapsed time")
  else if (!bars) requireValue(Array.isArray(axes) && axes.length === 2 && axes.every(text),
    file + " needs [x, y] axis labels")
  for (const f of frames) {
    const msg = file + " frame " + f.label
    requireValue([f.label, f.reading, f.reason].every(text), msg + " needs label, reading and reason")
    requireValue([f.bars, f.series, f.rows, f.events].filter(v => v !== undefined).length === 1, msg + " needs a single visual type")
    if (columns) {
      requireValue(Array.isArray(f.rows) && f.rows.length && f.rows.every(row =>
        Array.isArray(row) && row.length === columns.length && row.every(c => text(c) || Number.isFinite(c))),
      msg + " needs one number or label per column")
    } else if (timeline) {
      requireValue(Array.isArray(f.events) && f.events.length && f.events.every(row =>
        Array.isArray(row) && row.length === 2 && text(row[0]) && Number.isFinite(row[1]) && row[1] > 0),
      msg + " needs [label, duration] events with positive durations")
    } else if (bars) {
      requireValue(Array.isArray(f.bars) && f.bars.length && f.bars.every(row =>
        Array.isArray(row) && row.length === 2 && text(row[0]) && Number.isFinite(row[1])),
      msg + " needs [name, value] bars")
    } else {
      requireValue(f.bars === undefined && Array.isArray(f.series) && f.series.length >= 1 && f.series.length <= 2,
        msg + " needs one or two series")
      for (const s of f.series) {
        requireValue(text(s.name) && ["line", "dots"].includes(s.type) && Array.isArray(s.points)
          && s.points.length >= (s.type === "line" ? 2 : 1)
          && s.points.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)),
        msg + " needs a named line or dots with numeric [x, y] points")
      }
    }
  }
  return data
}

// Parse headings as Markdown so a heading inside a code sample cannot split a lesson.
function chapter(raw, env, visual) {
  const tokens = md.parse(raw, env)
  const pages = [], used = new Set()
  let current, sources, plotted = false, start = 0
  const html = end => md.renderer.render(tokens.slice(start, end), md.options, env)
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i], next = tokens[i + 1]?.content
    const name = env.file + " line " + (1 + (token.map?.[0] ?? 0))
    if (token.type === "heading_open" && token.tag === "h2" && !token.level) {
      const match = next.match(/^\[([a-z0-9-]+)\]\s+(.+)$/)
      if (!current && !match) continue
      requireValue(!sources && (match || next === "Optional sources"), name + " needs a lesson ID or final Optional sources")
      if (current) current.html = html(i)
      else requireValue(i === 0, name + " move introductory text inside the first lesson")
      start = i + 3
      if (!match) { sources = true; continue }
      const [, key, title] = match
      requireValue(id(key) && text(title) && !pages.some(p => p.id === key), name + " needs a unique lesson ID and title")
      current = { id: key, title, checks: [], experiments: [] }
      pages.push(current)
    } else if (token.type === "paragraph_open" && next === "<!-- visual -->") {
      requireValue(visual && !plotted && !sources, name + " expected one configured visual")
      plotted = true
      tokens.splice(i, 3, { type: "html_block", content: '<section id="explorer"></section>' })
    } else if (token.type === "fence" && ["check","explore"].includes(token.info.trim())) {
      requireValue(current && !sources && !token.level, name + " place this block in a lesson with a ## [slug] Title heading")
      let item
      try { item = JSON.parse(token.content) } catch (e) { throw new Error(name + " invalid JSON. " + e.message) }
      requireValue(item && typeof item === "object", name + " needs a JSON object")
      const check = token.info.trim() === "check"
      if (check) {
        checkQuestion(item, name, true)
        requireValue(!used.has(item.prompt), name + " repeats an inline question")
        used.add(item.prompt)
      } else validateVisual(item, name)
      const index = (check ? current.checks : current.experiments).push(item) - 1
      tokens[i] = { type: "html_block", content: `<section data-${check ? "check" : "explore"}="${index}"></section>` }
    }
  }
  if (!current) {
    const lesson = html()
    return { lesson: (visual && !plotted ? '<section id="explorer"></section>' : "") + lesson }
  }
  if (!sources) current.html = html()
  requireValue(pages.every(p => p.html.trim() && p.checks.length), env.file + " needs an inline check in every lesson")
  requireValue(!visual || plotted, env.file + " needs a <!-- visual --> marker")
  return { pages, sources: sources ? html() : undefined }
}

export function readCourse(directory) {
  const root = realpathSync(directory)
  const links = []
  function local(file, ext) {
    requireValue(text(file) && !isAbsolute(file) && file.endsWith(ext), "Expected a relative " + ext + " file")
    const path = realpathSync(resolve(root, file))
    const rel = relative(root, path)
    requireValue(!isAbsolute(rel) && !rel.startsWith(".."), file + " leaves the course folder")
    return path
  }
  function source(file, ext) {
    const content = readFileSync(local(file, ext), "utf8").trim()
    requireValue(content.length, file + " is empty")
    return content
  }
  const json = file => JSON.parse(source(file, ".json"))
  function render(file, lesson = false, lab, visual) {
    let raw = source(file, ".md")
    if (lesson) raw = raw.replace(/^# [^\n]+\n+/, "")
    requireValue(raw.trim(), file + " has no lesson body")
    try {
      const env = { file, units, lab, local, links }
      return lesson ? chapter(raw, env, visual) : md.render(raw, env)
    }
    catch (error) { throw new Error(error.message.startsWith(file + " ") ? error.message : file + " " + error.message) }
  }

  const { id: slug, title, goal, pace, guide, units, syncOrigin } = json("course.json")
  requireValue(id(slug) && [title, goal, pace].every(text), "Set a lowercase course id, title, goal and pace")
  requireValue(syncOrigin === undefined || (text(syncOrigin) && syncOrigin.startsWith("https://")
    && URL.canParse(syncOrigin) && new URL(syncOrigin).origin === syncOrigin),
    "Use the exact HTTPS origin for syncOrigin, without a path or trailing slash")
  requireValue(Array.isArray(units) && units.length, "Include at least one unit")
  const seen = new Set()
  const lessons = units.map((unit, i) => {
    const { id: key, title, section, opening, lesson, quiz, workshop, project, exam, key: answers, lab, visual } = unit
    requireValue(id(key) && !seen.has(key) && [title, section, opening].every(text),
      "Unit " + (i + 1) + " needs a unique id, title, section and opening")
    seen.add(key)
    requireValue((exam === undefined) === (answers === undefined), key + " needs both exam and key")
    requireValue(lab === undefined || text(lab), key + " has an empty lab")
    return {
      id: key, title, section, opening, lab, ...render(lesson, true, lab, visual),
      visual: visual === undefined ? undefined : validateVisual(json(visual), visual),
      ...practice(json(quiz), quiz),
      workshop: workshop === undefined ? undefined : render(workshop),
      project: project === undefined ? undefined : render(project),
      exam: exam === undefined ? undefined : render(exam),
      key: answers === undefined ? undefined : render(answers),
    }
  })
  const overview = guide ? render(guide) : undefined
  for (const { unit, anchor, href } of links) {
    requireValue(lessons[unit].pages?.some(p => p.id === anchor), "Unknown lesson link " + href)
  }
  return { id: slug, title, goal, pace, guide: overview, units: lessons, syncOrigin }
}

export function compile(directory, include = []) {
  const courses = [directory, ...include].map(readCourse)
  requireValue(new Set(courses.map(c => c.id)).size === courses.length, "Use a unique course id for each course in the library")
  const [course] = courses
  const asset = name => readFileSync(new URL("./reader/" + name, import.meta.url), "utf8")
  const sync = courses.some(c => c.syncOrigin)
  const parts = {
    CONNECT: sync ? "connect-src 'self'; " : "",
    STYLE: asset("style.css"),
    DATA: JSON.stringify(courses).replaceAll("<", "\\u003c"),
    LOGIC: ["logic", "explorer", "cases", "lessons", "library", ...(sync ? ["sync"] : [])]
      .map(name => asset(name + ".js")).join("\n"),
    APP: asset("app.js"),
  }
  const html = asset("index.html").replace(/<!--(CONNECT|STYLE|DATA|LOGIC|APP)-->/g, (_, key) => parts[key])
  const deck = ["#separator:Tab", "#html:false", "#tags column:3"]
  for (const unit of course.units) {
    for (const { front, back } of unit.cards) {
      deck.push(`[${course.id} ${unit.id}] ${front}\t${back}\t${course.id}::${unit.id}`)
    }
  }
  return { "study.html": html, "review.txt": deck.join("\n") + "\n" }
}

function build(args) {
  const check = args.includes("--check")
  const [dir, ...extras] = args.filter(a => a !== "--check")
  const usage = "Usage: node build.mjs COURSE_FOLDER [--include OTHER_COURSE]... [--check]"
  requireValue(dir && !dir.startsWith("-") && extras.length % 2 === 0, usage)
  const include = []
  for (let i = 0; i < extras.length; i += 2) {
    requireValue(extras[i] === "--include" && !extras[i + 1].startsWith("-"), usage)
    include.push(extras[i + 1])
  }
  for (const [file, contents] of Object.entries(compile(dir, include))) {
    const path = join(dir, file)
    if (check) {
      requireValue(readFileSync(path, "utf8") === contents, "Rebuild stale file " + path)
    } else {
      const tmp = path + "." + process.pid + ".tmp"
      writeFileSync(tmp, contents, { flag: "wx" })
      renameSync(tmp, path)
    }
    console.log(check ? "Verified" : "Built", path)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { build(process.argv.slice(2)) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
}
