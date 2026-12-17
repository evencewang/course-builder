import { readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import MarkdownIt from "markdown-it"
import { katex } from "@mdit/plugin-katex"

const md = new MarkdownIt({ html: false })
  .use(katex, { output: "mathml", trust: false, throwOnError: true, maxSize: 20 })

md.validateLink = url => /^https?:\/\//i.test(url) || /^[a-zA-Z0-9._/-]+\.(md|py|png|jpe?g|webp)$/i.test(url)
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
    const target = join(dirname(env.file), href)
    const unit = env.units.findIndex(u => u.lesson === target || u.workshop === target)
    if (unit >= 0) {
      token.attrSet("data-go", String(unit))
      if (env.units[unit].workshop === target) token.attrSet("data-tab", "workshop")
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

function practice(data, file) {
  const { questions, cards, cases } = data
  requireValue(Array.isArray(questions) && questions.length, file + " needs questions")
  const used = new Set()
  for (const [i, q] of questions.entries()) {
    const name = file + " question " + (i + 1)
    requireValue([q.prompt, q.hint, q.why].every(text), name + " needs prompt, hint and why")
    requireValue(!used.has(q.prompt), name + " repeats a prompt")
    used.add(q.prompt)
    if (q.choices !== undefined) {
      requireValue(Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.every(c => text(c) && c === c.trim())
        && new Set(q.choices).size === q.choices.length && q.choices.includes(q.answer),
      name + " needs distinct choices and an exact matching answer")
    } else if (q.answer !== undefined) {
      requireValue(Number.isFinite(q.answer), name + " needs a numeric answer or an open response")
    }
    if (q.tolerance !== undefined) {
      requireValue(Number.isFinite(q.answer) && Number.isFinite(q.tolerance) && q.tolerance >= 0,
        name + " needs a nonnegative numeric tolerance on a numeric question")
    }
    q.key = fingerprint([q.prompt, q.choices, q.answer, q.tolerance])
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
  const { title, prompt, control, hint, frames, axes } = data
  requireValue([title, prompt, control, hint].every(text) && Array.isArray(frames)
    && frames.length >= 2, file + " needs a title, prompt, control, hint and at least two frames")
  const bars = Array.isArray(frames[0].bars)
  if (!bars) requireValue(Array.isArray(axes) && axes.length === 2 && axes.every(text),
    file + " needs [x, y] axis labels")
  for (const f of frames) {
    const msg = file + " frame " + f.label
    requireValue([f.label, f.reading, f.reason].every(text), msg + " needs label, reading and reason")
    if (bars) {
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

export function readCourse(directory) {
  const root = realpathSync(directory)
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
      const parts = raw.split(/^<!-- visual -->[ \t]*$/m)
      requireValue(parts.length === 1 || (visual && parts.length === 2), "Expected one configured visual")
      if (visual && parts.length === 1) parts.unshift("")
      return parts.map(p => md.render(p, { file, units, lab, local })).join('<section id="explorer"></section>')
    }
    catch (error) { throw new Error(file + " " + error.message) }
  }

  const { id: slug, title, goal, pace, guide, units } = json("course.json")
  requireValue(id(slug) && [title, goal, pace].every(text), "Set a lowercase course id, title, goal and pace")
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
      id: key, title, section, opening, lab, lesson: render(lesson, true, lab, visual),
      visual: visual === undefined ? undefined : validateVisual(json(visual), visual),
      ...practice(json(quiz), quiz),
      workshop: workshop === undefined ? undefined : render(workshop),
      project: project === undefined ? undefined : render(project),
      exam: exam === undefined ? undefined : render(exam),
      key: answers === undefined ? undefined : render(answers),
    }
  })
  return { id: slug, title, goal, pace, guide: guide ? render(guide) : undefined, units: lessons }
}

export function compile(directory) {
  const course = readCourse(directory)
  const asset = name => readFileSync(new URL("./reader/" + name, import.meta.url), "utf8")
  const parts = {
    STYLE: asset("style.css"),
    DATA: JSON.stringify(course).replaceAll("<", "\\u003c"),
    LOGIC: [asset("logic.js"), asset("explorer.js"), asset("cases.js")].join("\n"),
    APP: asset("app.js"),
  }
  const html = asset("index.html").replace(/<!--(STYLE|DATA|LOGIC|APP)-->/g, (_, key) => parts[key])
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
  const paths = args.filter(a => a !== "--check")
  requireValue(paths.length === 1 && !paths[0].startsWith("-"), "Usage: node build.mjs COURSE_FOLDER [--check]")
  const dir = paths[0]
  for (const [file, contents] of Object.entries(compile(dir))) {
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
