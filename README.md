# Course Builder

Build a personal course around something you want to **do**. An AI skill turns a goal, available time and prior knowledge into lessons and assessments. A local app turns the source files into a study guide you can open in a browser, even offline.

[Try the four-lesson writing course](example/study.html) · [See the source](example/course.json) · [Authoring guide](references/format.md)

On GitHub, download the HTML file with **Download raw file**, then open the saved copy in a current browser. The reader needs no installation, API key or server. Choose **Writing clear instructions** in **My courses** and start by editing a museum sign. Match the details to their jobs, then move the slider in the second unit to see who would make an unnecessary call. Use **Study tools → Design another course** to prepare a brief.

The library and lessons open in dark mode. Use the sun or moon in the top bar to switch at any time. The reader remembers this choice across the courses in your library. Use **Courses** to return to the list, where **Continue** shows your last lesson or activity. A course link such as `study.html#course/clear-instructions` goes straight to that course.

## Build your own course

Use Node.js 22 or later for authoring. A learner needs only the generated study file. Clone this project and install its build dependencies.

```sh
gh repo clone evencewang/course-builder
cd course-builder
npm ci --ignore-scripts
npm test
```

**With a file-capable AI assistant**, open the clone and ask it to follow [SKILL.md](SKILL.md). If you use a local skill directory, the whole checkout belongs in it so the builder, references and example stay together. For a fresh Codex installation on macOS or Linux, you can clone directly into the skills directory instead of making the clone above.

```sh
mkdir -p "$HOME/.codex/skills"
gh repo clone evencewang/course-builder "$HOME/.codex/skills/course-builder"
cd "$HOME/.codex/skills/course-builder"
npm ci --ignore-scripts
```

Start a new session in your learning workspace. Here is a brief you can adapt.

> Use $course-builder to create a beginner course in a new folder called field-notes. I want to identify three local bird calls and distinguish them from similar calls in a recording I have never heard. I have four hours over two weekends and a phone. I know the birds by sight. I learn from slow demonstrations and comparisons. Use free resources and give me a visual or text alternative to each audio explanation. Test me without revealing the answer.

**With an editor**, copy the [example folder](example) into its own course directory. Edit the manifest, lesson Markdown and practice JSON using the [format guide](references/format.md). To build or check the result, run from the framework directory.

```sh
node build.mjs ../field-notes
node build.mjs ../field-notes --check
```

The build updates two files in the course directory.

| Output | Use |
|---|---|
| `study.html` | Read lessons, adjust charts, attempt quizzes, submit tests, save project evidence and schedule reviews |
| `review.txt` | Import the same recall prompts into [Anki Desktop](https://apps.ankiweb.net/) if you prefer its scheduler |

## Put several courses in one library

Pass each additional course folder explicitly. For example, from the framework folder, build a library of field notes and the writing course.

```sh
node build.mjs ../field-notes --include example
node build.mjs ../field-notes --include example --check
```

The first folder receives both files. The HTML contains **all** selected courses, including their answer keys. Share it only with people who may see every included course. The review deck covers the first course. Build another course on its own to get its deck. Use a unique, stable ID for each course so answers, notes and reviews stay separate. Repeat the same `--include` arguments when rebuilding.

Keep the source files for future revisions. Change the input files and rebuild. Editing the generated page directly makes the next build overwrite that work.

The [product brief](PRODUCT.md) and [design guide](DESIGN.md) describe the library, reading column and interactive exercises in both themes.

## Pick a depth

| Goal | Evidence of learning |
|---|---|
| Explain | Recognize a distinction and teach it through an unfamiliar example |
| Apply | Complete a task independently under changed constraints |
| Analyze | Compare methods, diagnose a failure and justify a choice |
| Investigate | Test a claim against alternatives and defend the limits of the evidence |

The skill asks what you know, what you find difficult and how you like to learn. It uses these as starting assumptions. The next examples depend on what you can do independently. Choose **Check progress** to record a sticking point and prepare a follow-up prompt.

## How practice works

- **Study one idea at a time.** A unit can hold a sequence of short lessons. Use **Find a lesson** to search the examples and explanations. Each lesson remembers its own notes. Outside sources are optional by default.
- **Try it immediately.** Make a choice, enter a number or fraction, order steps or match terms. A miss gives a clue and the option of seeing the worked answer. The lesson list marks pages where every check has been solved, including retries with help. These checks stay separate from quiz scores and unit completion.
- **Predict and inspect.** Change one input at a time in a timeline, table or graph. Keep the slider still and change a second condition to test what would reverse a decision. Every graph has a numerical view. Markdown, math, local images and interactive examples travel with the file.
- **Practice.** Numbers and choices are scored locally. Written reasoning gets a model answer and criteria for self-marking. An attempt with a hint is tagged. The reader preserves each submitted answer, including the first one.
- **Build and test.** In an applied course, open **Workshop** and make something without copying the example. Deliberately break one assumption. Record an input, a result, a failure and what you changed. Use the artifact again in a later project.
- **Demonstrate.** Mark every quiz item and reach 80% unaided on the latest attempts, rounded up to a whole question. Record your work. In units with independent cases, solve the first in **Check progress**. The app evaluates numeric targets, and you check your reasoning after submission. A miss leads to a different problem. First attempts and repairs remain distinct. Projects require evidence and tests require a submitted and checked attempt. All units stay open for browsing.
- **Use it again.** Seven days after passing or repairing the first case, **Review** presents another situation without the lesson title. The app counts later cases separately from unit completion. It checks due dates locally when you study. No notifications, accounts or background jobs are needed.
- **Remember.** A unit enters review after its first quiz submission. Misses return after ten minutes. Correct recalls move out by 1, 3, 7, 14 and then 30 days. This simple schedule is independent of Anki.
- **Revise.** Export progress and share a chosen excerpt with your tutor. Ask it to distinguish a missing step from a method-choice or memory problem and give a new case. Keep completed attempts when updating a course.

Worked examples and delayed practice draw on the [IES study guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/1). Changed cases are motivated by [research on retrieval and transfer](https://pubmed.ncbi.nlm.nih.gov/20804289/). The cutoffs and timing are product choices, open to revision.

## Tools, privacy and limits

The reader prepares editable prompts for a tutor you choose. It does not contact a model. In a coding course, an optional [marimo](https://docs.marimo.io/guides/editor_features/ai_completion/) notebook can provide a live experiment and in-editor AI. [Integration notes](references/integrations.md) cover provider choice, notebook rules, costs and Anki imports. Hosted assistants may receive what you share.

Progress stays in your browser by default. On a private website, an author with a compatible server can enable [sync across devices](references/integrations.md#private-progress-sync) for each course. The downloaded reader always works locally.

Use **Study tools → Export progress** regularly. The file contains your work. Opening a different copy, clearing browser data or using private mode can make local records unavailable. Browser behavior for [storage on local files](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) varies. A restore replaces the current record after confirmation and syncs that replacement when enabled. Share a generated course without your backups.

This is a self-study tool. Answer keys are embedded so you can study offline. An instructor who needs secure assessment should use a supervised system. Confirm external links, numerical answers and source claims before relying on an AI-authored course. Only run notebooks and commands you have reviewed.

## Reuse

This repository is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). It allows reuse, changes and distribution under its terms, including specified institutional uses. Keep the license or its URL with redistributed copies, including the reader embedded in a generated course. Commercial uses outside those permissions need separate permission. External materials, dependencies and independently authored lesson content retain their respective rights.
