# Authoring a course

The skill root contains `SKILL.md`, `build.mjs` and `package.json`. See [the working example](../example/course.json). Keep new courses in separate writable folders. Source files use UTF-8.

## Manifest

Create `course.json`. Use one unit per lesson. Paths are relative to the course root. Choose stable lowercase ASCII IDs (letters, digits, hyphens, up to 63 characters, start with a letter or digit). Give each course its own ID.

```json
{
  "id": "field-notes",
  "title": "Field notes",
  "goal": "Separate observations from interpretations in a field report.",
  "pace": "One afternoon",
  "guide": "guide.md",
  "units": [{
    "id": "01",
    "section": "Observation",
    "title": "What did you actually see?",
    "opening": "A bird flies away as a dog approaches. Which parts did you observe?",
    "lesson": "lesson.md",
    "quiz": "quiz.json",
    "project": "project.md",
    "exam": "test.md",
    "key": "marking.md"
  }]
}
```

`guide`, `project` and `lab` are optional. Supply `exam` and `key` as a pair on milestone units. The guide should give a route, starting diagnostic, total time and review plan. A lab is a **displayed command string**, for example `"lab": "uv run marimo edit labs/model.py"`. Provide the actual lab, dependencies and verification separately. Include a low-tech equivalent. Never put credentials in the command.

Use Markdown. The reader supplies the lesson title and removes a leading H1. Use H2 for lesson sections. Link via HTTPS to external sources. Link between lessons using relative Markdown paths, and to the unit's own Python lab if its path occurs in the lab command. For illustrations you can redistribute, add `![Descriptive alt text](figures/map.png)` relative to the Markdown file. Local PNG, JPEG and WebP files are embedded with their metadata. Remove sensitive metadata first. Use plain ASCII paths without spaces. Other files belong in documentation outside the reader. Raw HTML is disabled. Math uses inline `$x^2$` and separate lines with `$$` for display equations. Use KaTeX-compatible notation and explain the symbols.

## Interactive visuals

Put `"visual": "arrivals.json"` in the unit. In the lesson put `<!-- visual -->` alone on a line where the experiment helps, ideally between an initial case and the full explanation. Without the marker the visual appears first. The [working bar example](../example/arrivals.json) uses the same changing input in a writing lesson.

Give each visual a plain-text `title`, a `prompt` asking for a prediction about a later frame, a `control` naming the changing quantity, a `hint` and at least two `frames`. Each frame has a `label`, a numerical or observational `reading` and a plain-language `reason`. The slider visits frames in order. Use one of these formats throughout.

- For bars, put `"bars": [["North", 5], ["South", 2]]` in each frame. Keep units consistent. Zero is the common baseline.
- For a plot, put `"axes": ["Time", "Distance"]` at the top level. In each frame give one or two named series, for example `"series": [{"name": "Trip", "type": "line", "points": [[0,0],[1,3]]}]`. Use `line` for ordered coordinates or `dots` for observations. The scales stay fixed and a table exposes the values.

Verify the first and last frames and at least one intermediate case. Use a small table and a hint instead of an interactive example when nothing meaningful changes.

## Practice files

Each unit's quiz file holds a nonempty `questions` list and nonempty `cards` list. Question text is plain text. These are the three grading modes.

```json
{
  "questions": [
    {
      "prompt": "Which claim reports a visible event?",
      "choices": ["A gull landed", "A gull felt safe"],
      "answer": "A gull landed",
      "hint": "Which could you timestamp from a video?",
      "why": "Landing is visible. A feeling is an inference."
    },
    {
      "prompt": "You observed flight in 2 of 3 encounters. Give the fraction or decimal to two places.",
      "answer": 0.6666666666666666,
      "tolerance": 0.005,
      "hint": "Use all encounters in the denominator.",
      "why": "Two divided by three gives 0.666…"
    },
    {
      "prompt": "Rewrite “the gull was angry” as an observation and a hypothesis. State any assumed evidence.",
      "hint": "Imagine what a camera could capture.",
      "why": "Suppose the gull called twice. It may have been alarmed. Credit an observable detail labeled as assumed and a separate tentative inference."
    }
  ],
  "cards": [
    ["What can a camera check directly?", "Visible behavior. Motive needs separate evidence."]
  ]
}
```

A choice answer matches a choice exactly. Numeric answers accept decimals and fractions. Specify absolute tolerance for rounded answers. Omit `answer` on open questions and give criteria plus a concise example in `why`. Use unique prompts and card fronts within a unit. A card pair contains no tabs or newlines. Write a hint that cues a step without disclosing the answer.

Quiz records follow unit ID and a fingerprint of the prompt, choices, answer and tolerance. Scheduling follows unit ID and card front. A change to those fields starts a fresh item. Keep a backup before revising a course. Assign a new unit ID for a replacement assessment that needs fresh evidence.

## Workshops and independent cases

For applied courses add `"workshop": "workshop.md"` to each unit. The reader shows it in its own tab. In the Markdown, teach a hard step with an example, assign an independent construction, show how to test it and ask where it fails. Keep complete solutions to learner tasks out of the instructions. Link from a later lesson or project to the workshop via a relative Markdown path.

In that unit's quiz JSON, add `cases` alongside `questions` and `cards`. Supply exactly two objects. The first appears in Check progress. The second appears in Review seven days after the first passing or repaired solution. For a short course with a fixed earlier follow-up, put a different independent exercise in the guide for that session and keep the later check available. Use a different decision context. Let the learner identify the method. Each object looks like this.

```json
{
  "prompt": "A watch gains 2 minutes every hour. After 3 hours it says 10:00. It started correct. Give the actual time and explain your correction.",
  "target": "Minutes to subtract",
  "answer": 6,
  "criteria": [
    "Three hours at two minutes per hour produce a six-minute lead.",
    "The watch is fast, so subtract to get 9:54. Adding would move in the wrong direction."
  ],
  "repair": "Another watch loses one minute each hour. It started correct and reads 15:00 after four hours. What time is it?",
  "check": "The watch lags by four minutes. Add them to get 15:04."
}
```

Use a short `target` label with a numeric `answer` and optional absolute `tolerance` when objective scoring helps. Omit all three for a nonnumeric performance, as in the [writing example](../example/actors.json). Every case needs at least two concrete criteria that teach how to check a solution. Include the result, reasoning and a constraint or failure mode. The repair is a new independent task, with a separate check hidden until its submission.

These fields are optional for existing courses. Adding cases preserves previous work and adds a completion requirement, so a previously completed unit can reopen. Case progress follows the prompt, target, answer, tolerance and repair. Changing the first case also starts a new later check. Preserve these fields during cosmetic edits. Test a wrong result and a repair as well as a first-time pass.

Describe the limits of evidence. The reader never executes submitted code or listens to a performance. For programming, document how to run local checks on trusted learner files and record the result. For music, give an exact bar or recording to play, what to listen for and how to compare takes. Supply optional audio as separate files with plain filenames and an offline exercise for anyone without them. Local audio links are not rendered.

## Build and check

Use Node.js 22 or later. Run from the skill root, substituting the actual course directory. Install dependencies once in the framework if absent.

```sh
npm ci --ignore-scripts
node build.mjs /path/to/course
node build.mjs /path/to/course --check
```

The build writes `study.html` and `review.txt`. Keep the authoritative Markdown and JSON. Check for unrelated existing files before overwriting outputs. The check compiles sources again and fails on stale output. It cannot verify a mathematical claim or open a link for you.

If tools are unavailable, create the sources and describe pending checks. With an existing course, open the study file directly. See [the integrations guide](integrations.md) for Anki, marimo and tutor prompts.
