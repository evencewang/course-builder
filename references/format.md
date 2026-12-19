# Authoring a course

The skill root contains `SKILL.md`, `build.mjs` and `package.json`. See [the working example](../example/course.json). Keep new courses in separate writable folders. Source files use UTF-8.

## Manifest

Create `course.json`. Each unit groups the lessons leading to one assessed skill. Paths are relative to the course root. Choose stable lowercase ASCII IDs (letters, digits, hyphens, up to 63 characters, start with a letter or digit). Give each course its own ID.

The library shows the course `title`, `pace` and `goal`. Use a short, concrete goal that names what the learner will do. The course link ends in `#course/ID`. Changing an ID breaks old bookmarks and starts a new progress record. See the [design guide](../DESIGN.md) for rules on reading length, figures and visual feedback.

Leave `syncOrigin` out for a local course. On an authenticated site with [private progress sync](integrations.md#private-progress-sync), set it to the exact HTTPS origin for that course, for example `"https://learn.example.org"`. Omit the trailing slash.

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

Use Markdown. The reader removes a leading H1 from the lesson file. Link between units, workshops, projects and tests using relative Markdown paths. A link like `[Where the guide stands](actors.md#handoff)` opens a specific lesson by ID. Use HTTPS for optional references. Link to the unit's own Python lab if its path occurs in the lab command. For illustrations you can redistribute, add `![Descriptive alt text](figures/map.png)` relative to the Markdown file. Local PNG, JPEG and WebP files are embedded with their metadata. Remove sensitive metadata first. Use plain ASCII paths without spaces. Other files belong in documentation outside the reader. Raw HTML is disabled. Math uses inline `$x^2$` and separate lines with `$$` for display equations. Use KaTeX-compatible notation and explain the symbols.

## Short lessons and inline practice

After the optional H1, start the lesson file with `## [stable-id] A specific task`. Each such heading starts a new page. Use H3 inside pages. Keep IDs unique within the unit. Each page needs at least one `check`. Aim for two or more interleaved with the teaching. Keep external links in a final `## Optional sources` section. The reader folds it under the last page. Older units without page headings still render as a single document.

Each unindented fenced `check` block contains one JSON object with a unique prompt, a first-step hint and a worked explanation. Use plain text in all fields. The block can go between any two paragraphs. Here is the body of a sample page.

~~~~markdown
## [tide] Which tide is higher?

Use one fixed mark on the harbour wall. At noon the water is 20 cm below the mark. At six it is 5 cm above.

```check
{"prompt":"How many centimetres did the water rise?","answer":25,"hint":"Count up to the mark first.","why":"It rose 20 cm to the mark and another 5 cm beyond it. The change is 5 − (−20) = 25 cm."}
```

The sign depends on which reading is later. Reversing the times changes a rise of 25 cm into a drop of 25 cm.

```check
{"prompt":"Which value gives a positive rise?","choices":["Earlier minus later","Later minus earlier"],"answer":"Later minus earlier","feedback":["This gives a positive value for a fall.","You measured change in the direction of time."],"hint":"Try starting at zero and rising by two.","why":"The change is the ending height minus the starting height. Starting at 0 and ending at 2 gives +2."}
```
~~~~

- **Numbers** accept decimal or fraction input. Specify a numeric `answer` and optionally a nonnegative absolute `tolerance`. Tell learners how to round.
- **Choice** uses distinct `choices` and an `answer` equal to one full option. Supply one `feedback` string per option to address that specific line of thought.
- **Ordering** replaces the answer with `"order": ["Fill the kettle","Boil that water","Pour the boiled water"]`. Use at least three distinct steps with genuine dependencies. The reader shuffles them.
- **Matching** uses `"pairs": [["Minute","Time"],["Metre","Length"],["Gram","Mass"]]`. Both sides must be unique. Give two to six unambiguous pairs for a small screen. The reader shuffles the second column.

See [the writing course](../example/actors.md) for ordering and matching. The reader stores drafts, first attempts, hints and retries by unit and question fingerprint. Editing a prompt, answer, choices, tolerance, steps or pairs starts a new record. Editing the explanation does not. The current lesson and notes follow the stable page ID. A practice tick requires a correct attempt on every check in that lesson. It can include help. It leaves independent performance and review schedules unchanged.

## Interactive visuals

Put `"visual": "arrivals.json"` in the unit. In the lesson put `<!-- visual -->` alone between blank lines where the experiment helps. Without the marker a legacy single-document lesson places the visual first. A paged unit with a visual requires one explicit marker. The [working bar example](../example/arrivals.json) uses changing input in a writing lesson. For additional in-page experiments put the same JSON directly in a fenced `explore` block. Each experiment has independent controls.

Give each visual a plain-text `title`, a `prompt` asking for a prediction about a later frame, a `control` naming the changing quantity, a `hint` and at least two `frames`. Each frame has a `label`, a numerical or observational `reading` and a plain-language `reason`. The slider visits frames in order. Use one of these formats throughout.

- For bars, put `"bars": [["North", 5], ["South", 2]]` in each frame. Keep units consistent. Zero is the common baseline.
- For a plot, put `"axes": ["Time", "Distance"]` at the top level. In each frame give one or two named series, for example `"series": [{"name": "Trip", "type": "line", "points": [[0,0],[1,3]]}]`. Use `line` for ordered coordinates or `dots` for observations. The scales stay fixed and a table exposes the values.
- For a changing table set `"columns": ["Time","Reading"]` and give each frame `"rows": [["Noon", -20], ["6 pm", 5]]` with a string or number in each cell. A changed cell is highlighted. Explain the change in words as well.
- For a timeline set `"measure":"min"` and give each frame a sequence such as `"events":[["Prep",2],["Steam",5]]`. Durations must be positive. Equal durations take up the same space across frames.

To compare two inputs independently, add a `compare` label such as `"Oven temperature"`. Give every frame a `setting` such as `"180 °C"` or `"200 °C"`. Repeat the same slider labels in the same order for each setting, for example 10, 15 and 20 minutes. Changing temperature leaves the time and chart scales fixed. The first setting in the file is the default.

Add a plain-text `goal` when the learner can aim for a particular result. Set `hit` to true or false on every frame with at least one of each. List every acceptable setting. Explain a miss without spoiling the search. These experiments are ungraded.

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
