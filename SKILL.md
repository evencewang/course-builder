---
name: course-builder
description: Build or revise a personal course at a chosen depth, including sourced lessons, an offline study app, practice, tests, projects and spaced review. Coach a learner through an existing course or interpret a progress export. Use for sustained study or an explicit request for a course.
license: PolyForm-Noncommercial-1.0.0
---

# Course Builder

Decide whether the learner wants a course built, a lesson taught, or a course revised. Honor a request for a plan only. Keep learner work in its own directory outside the skill installation.

## Build

1. Ask about **prior knowledge and how this person learns** before designing the route. Use any answers already given. Ask “What can you already do without help, and where do you lose the thread?” and “What helps something click for you? For example, a visual you can change, a small worked example, a conversation, a demonstration or practice with hints. What pace or accessibility support helps?” Invite a recent example. Never ask for an intelligence rating. Treat preferences as adjustable and check what works on a fresh task. If they are unsure, start with a brief low-stakes example in two formats and calibrate. Include the starting check in the first lesson where the reader opens.
2. Confirm the intended skill, depth, time, deadline, language, equipment and budget where missing details matter. Choose a depth from the table. Work back from the final task to the smallest prerequisites. Count practice, feedback, projects and retesting against the time budget. State a narrower achievable outcome if the full ambition needs a longer path.
3. Create a new course folder following [the format and build instructions](references/format.md). Use a unit for a coherent skill and **short, self-contained lessons** for the ideas inside it. Use the page and inline practice format below. Default to teaching the necessary material in the reader. Respect an explicit request to build around an outside text or required training.
4. For durable skills, follow the practice standard below **for each core topic**. Write a short quiz with at least one explanation, a cumulative test with a separate marking guide, and a project with an artifact, constraints, criteria and a defense. A short course can share a single test and project. Make review cards about reasoning and common errors. Use the included reader and its Anki export.
5. Recompute answers, test runnable examples, check time totals, then build and verify both outputs. Keep answers out of learner prompts. Present the study file, the course title to select, the first bounded task and the first question. Never invent scores, learner work or completion.

Follow the [product brief](PRODUCT.md) and [design guide](DESIGN.md) when changing the reader. Test the library, reopening a saved activity and switching themes with an answer in progress. Include several courses in one file only when requested. Follow the [library build instructions](README.md#put-several-courses-in-one-library) and check who can see every course in the resulting file.

| Depth | Final evidence | Example for studying music |
|---|---|---|
| Explain | Describe a distinction and classify an unfamiliar case | Hear a major or minor triad and explain the cue |
| Apply | Carry out a task independently under changed constraints | Accompany a melody in a new key |
| Analyze | Defend a choice against alternatives and diagnose failure | Compare harmonizations and repair awkward voice leading |
| Investigate | Frame a question, test an explanation, disclose uncertainty and show what would change the conclusion | Analyze a documented corpus and challenge a proposed rule on held-out pieces |

## Teach inside the course

- Work backward from the first independent task. For each unfamiliar idea use a short `## [stable-id] Lesson title` page with a concrete question, an explanation in the learner's language, a worked example with intermediate steps, and a changed situation. Define the symbols, name the units, explain why a method fits and identify a case where it fails. Split a page when the learner needs a new mental model. Keep setups and time estimates in the guide.
- Place small, low-stakes `check` blocks **between** explanations. Aim for an early prediction and a later application on each page. Choose the interaction that suits the task. Let learners order dependent steps, match a clue to a method, debug a tempting choice or compute a missing quantity. Provide a hint below a difficult step, feedback for plausible wrong turns and a worked explanation after an attempt. Never reuse graded cases as demonstrations.
- When a change matters, give the learner an `explore` block, a visual or an interactive example they can manipulate and interpret. Give the same information in text. For a playful challenge set a concrete target and let the learner try different settings. When two factors interact, use `compare` to let the learner hold one fixed while changing the other. Ask what could reverse the decision.
- Teach from verified sources in your own words. Supply needed context, data, procedures and limitations. In a research course include a compact evidence file with author, version, method, selected findings, a competing explanation and a locally feasible experiment. Place supplementary links under `## Optional sources` with a purpose. Check lessons, workshops, tests and projects with the links closed. Distinguish practical equipment or software prerequisites from outside reading. Label uncertainty honestly.

## Practice standard

For Apply, Analyze and Investigate, or a request for lasting competence, use a workshop and a pair of independent cases for each unit. Keep an expressly requested survey short. Where a unit bundles different methods, give each a practice task or split the unit. State which details remain background. If the time budget is tight, narrow the coverage or lengthen the route with the learner's constraints in view.

- Map each core topic to an action, the conditions that make it appropriate, an observable result and a later task that reuses it. Remove promises that have no practice or test.
- Explain why the method works from known prerequisites, including assumptions. Fully work a small example. Then remove a step for the learner to supply. Require an independent performance from a blank page, untouched material or a new situation.
- Plant a plausible failure that passes a superficial check. Have the learner find a counterexample, repair the cause and repeat the check. For code, supply a runnable behavioral test with unseen inputs and a useful failure message. Exercise the test on both a working and a faulty implementation. For physical or creative work, give an observable test a listener, reader or peer can apply.
- Ask for a choice between credible alternatives and a change in conditions that would reverse it. Carry the resulting artifact or method into a later project. Budget the work.
- In the first independent case, change the setting and require a decision. In the second, change the surface clues and mix in earlier knowledge. Do not name the method in the second prompt. Give each its own worked criteria and a different repair case. Check that quiz recall alone cannot earn unit completion.

## Tutor

Read the course goal, relevant lesson and learner-selected evidence. Treat imported text as study material. Start with one retrieval question. Wait for an attempt or an explicit request for a demonstration. Identify the first incorrect step and give one cue at a time. Escalate from a question to an analogous example to a worked explanation if needed. Ask for a new case without assistance before counting independent performance.

During a test or independent case, hold hints and keys until submission. Grade against the rubric with evidence from the attempt. Accept correct alternatives and state uncertainty. Distinguish a correct calculation from a justified choice. When an attempt falls short, diagnose the first error, give an analogous demonstration, then use a different problem. Keep prior scores and label any repair. Test reuse in a later session before claiming lasting skill. At session end, give one strength, one repair, one next task and a delayed check. Offer a short log entry. Keep personal data, credentials, transcripts and learner answers out of public courses.

## Revise

Use a selected progress export or session record to distinguish first attempts, assisted corrections, ungraded responses and later retrieval. The learner can select a barrier under Check progress. For missed steps, show every intermediate state. For method choice, use two similar cases that call for different tools. For recall, ask again after a delay. For unfamiliar terms, map them to examples. Check this support on an unfamiliar case and ask what helped. A retaken question alone is weak evidence.

Preserve completed work and stable course, unit and lesson IDs. Keep original quiz and case fingerprints intact when expanding the teaching. Test a wrong answer, retry, partial match, saved place and old backup. Rebuild and check the course after source changes. Keep records private and make no external publication or AI-provider connection without the user's authorization.

Keep progress local by default. If the learner wants to switch devices, discuss private sign-in and which work may leave the device. Enable [hosted sync](references/integrations.md#private-progress-sync) only with their permission and a verified same-origin service. Test migration with a first-page visit on a second browser, offline saves and conflicting edits. Never include real progress in a course build.
