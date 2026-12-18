---
name: Study
description: A quiet university course reader for long sessions, with playful details in the exercises.
colors:
  page: "oklch(20.5% .006 155)"
  page-light: "oklch(97.5% .008 95)"
  rail: "oklch(18% .006 155)"
  rail-light: "oklch(95% .009 112)"
  paper: "oklch(24.5% .008 150)"
  paper-light: "oklch(94% .010 105)"
  field: "oklch(18.5% .006 155)"
  field-light: "oklch(99% .005 95)"
  ink: "oklch(89% .016 90)"
  ink-light: "oklch(27% .012 156)"
  heading: "oklch(94% .015 90)"
  heading-light: "oklch(21% .014 155)"
  muted: "oklch(72% .013 110)"
  muted-light: "oklch(45% .016 155)"
  rule: "oklch(34% .009 140)"
  rule-light: "oklch(85% .012 125)"
  axis: "oklch(59% .017 145)"
  axis-light: "oklch(57% .017 145)"
  accent: "oklch(78% .068 152)"
  accent-light: "oklch(40% .071 158)"
  accent-hover: "oklch(85% .06 152)"
  accent-hover-light: "oklch(33% .066 158)"
  on-accent: "oklch(19% .022 157)"
  on-accent-light: "oklch(98.5% .006 95)"
  wash: "oklch(30% .026 150)"
  wash-light: "oklch(91% .027 150)"
  series: "oklch(78% .086 265)"
  series-light: "oklch(44% .095 265)"
  series-bg: "oklch(31% .038 265)"
  series-bg-light: "oklch(92% .032 265)"
  ochre: "oklch(81% .091 80)"
  ochre-light: "oklch(43% .085 62)"
  highlight: "oklch(34% .048 78)"
  highlight-light: "oklch(90% .07 88)"
  issue: "oklch(79% .108 37)"
  issue-light: "oklch(44% .138 34)"
typography:
  display:
    fontFamily: 'Charter, "Iowan Old Style", "Palatino Linotype", Georgia, serif'
    fontSize: "2.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-.03em"
  headline:
    fontFamily: 'Charter, "Iowan Old Style", "Palatino Linotype", Georgia, serif'
    fontSize: "2.45rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-.03em"
  title:
    fontFamily: 'Charter, "Iowan Old Style", "Palatino Linotype", Georgia, serif'
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-.027em"
  body:
    fontFamily: 'Charter, "Iowan Old Style", "Palatino Linotype", Georgia, serif'
    fontSize: "1.225rem"
    fontWeight: 400
    lineHeight: 1.68
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: ".925rem"
    fontWeight: 550
    lineHeight: 1.4
rounded:
  control: "6px"
  dialog: "10px"
spacing:
  small: "8px"
  medium: "16px"
  large: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  answer-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "11px"
  tab:
    textColor: "{colors.muted}"
    padding: "9px 0 12px"
  practice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "22px 24px"
---

# Study

## Overview

**Creative North Star: "A library at dusk"**

A learner sits down after dark to finish one idea before bed. The shelf shows the book and the page they last visited. Opening it brings the next sentence, diagram and exercise into a single column.

Use the quiet rhythm of a university course reader. The warmth comes from soft ivory type on charcoal, the printed cover and a good question. Keep the controls familiar enough to use without breaking concentration.

**Key Characteristics:**
- One course per row and one reading column per lesson.
- A small number of muted green actions and thin rules.
- A change of typeface when the learner moves from reading to doing.

## Colors

The frontmatter uses OKLCH. Unqualified names describe dusk. The corresponding light variants describe daylight. The reader pairs them in `reader/style.css`.

### Primary

- **Muted green** (oklch(78% .068 152)) marks the main action, current tab, links and the first data series.
- **Green wash** (oklch(30% .026 150)) marks a selected item or a solved exercise. Include the selection or verdict in text.

### Secondary

- **Ochre** (oklch(81% .091 80)) identifies a practice prompt or the current lesson marker. A deeper ochre highlights a changed cell.
- **Blue** (oklch(78% .086 265)) distinguishes the second series. Also change line dashes or point shapes.
- **Clay** (oklch(79% .108 37)) signals a problem with an answer or with saving work. Say what happened and what to do.

### Neutral

- **Charcoal** (oklch(20.5% .006 155)) forms the page. Use the slightly darker rail for navigation and the lighter paper for a task.
- **Soft ivory** (oklch(89% .016 90)) carries the prose. Use the brighter heading ink sparingly. Daylight uses dark ink on warm paper.

**The Contrast Rule.** Check both themes. Keep normal text at or above 4.5 to 1 and essential graphical marks at or above 3 to 1 against their backgrounds.

## Typography

Charter carries book titles, lesson headings and prose. Fall back to Iowan Old Style, Palatino Linotype and Georgia. Use the system sans for navigation, forms and data. Keep code in the system monospace and retain native mathematical typesetting.

### Hierarchy

- **Display** gives the library its heading. Use 2.05rem on phones.
- **Headline** introduces a single lesson. Reduce to 2rem on phones.
- **Body** stays within a 42rem column, roughly 65 to 75 characters. Keep the line height at 1.68 even when reducing the size to 1.15rem on small screens.
- **Label** keeps controls compact. Use tabular figures in progress and data tables.

## Elevation

Surfaces are flat. A one-pixel rule separates the toolbar, contents and experiments. Only a dialog dims the page behind it. A short confirmation can appear after an answer. Respect reduced motion and keep the position of the page stable when changing a theme.

## Components

### Library

Constrain the shelf to 57rem. A single link contains the printed cover, title, pace, course goal and action. Show the last activity beside Continue. On narrow screens keep title and pace beside the cover, with the explanation and action below.

### Navigation

Keep the route back to Courses and the theme switch visible. Below 901px, Contents opens the course outline. Leave the current lesson, reviews and drafts intact when the learner changes the light.

### Buttons

- **Primary** uses a solid green fill for the next action.
- **Secondary** uses a one-pixel outline for alternatives such as Hint.
- **Focus** uses a visible two-pixel outline with space around the control.

### Answer fields

Give each field a visible or accessible label. Use a quiet inset surface and a legible outline. Keep the first attempt, then offer specific feedback before showing a worked answer.

### Practice and experiments

Use one gently tinted surface for a short exercise. Let a figure sit directly in the reading flow between thin rules. Pair each graph with accessible values. Use the same units on the control, in the graph and in the explanation.

## Do's and Don'ts

### Do

- Do start in dark mode and apply a saved preference before the first paint.
- Do put playful details in the exercise itself, such as a challenge to reach a target.
- Do check long headings, code, equations and full answer forms on a narrow screen.

### Don't

- Don't turn the library into generic AI dashboards or promotional course tiles.
- Don't add decorative sparkles or gamified streaks.
- Don't use a bright page on first open or leave plots on a fixed white background.
- Don't expose notes or private answers in the library or public examples.
