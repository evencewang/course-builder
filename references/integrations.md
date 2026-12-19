# Adding tools only where they help

## AI tutor

The standalone reader assembles an editable prompt from the current task and learner input. Review and paste it into the learner's chosen assistant. The reader never contacts a model or stores API keys. A file-capable agent with the course-builder skill can also use the course sources and a progress export the learner intentionally shares. Do not read answer keys while leading an independent attempt.

## Private progress sync

The default build omits the network client. An author can supply a private server and set `syncOrigin` in each opted-in course. The client only runs at that exact HTTPS origin. It uses the browser session and the same site's `/api/progress/<course-id>`. Protect the page and API with sign-in. Use a personal browser profile because it retains a local copy after sign-out.

- GET returns `{"owner":"opaque-user-and-course-id","revision":0,"state":null}` before the first save. Later reads return the current positive integer revision and the full progress export as `state`.
- PUT accepts the same three fields, with the last known revision and proposed progress. Verify the signed identity, request origin, JSON type, size, course, owner and progress shape. Write only if the stored revision still matches, in one transaction. Return the same `owner` and the incremented `revision` as JSON. Return 409 for a stale revision. The client then fetches both versions for comparison.
- Derive ownership from the authenticated account. Keep previous versions recoverable. Disable response caching, cross-origin access and logging of learner work or session credentials. The API never receives local files, theme preferences or AI prompts.

Open the original browser first after enabling sync. The reader recognizes previous work and skips empty first-page visits. Wait for **Synced across devices** before switching. If both copies changed, use **Compare copies**. After choosing, **Export last replaced copy** retrieves the other version in that browser until you resolve another conflict. Anki schedules remain separate.

## Review cards

The reader starts scheduling cards after the learner submits a question in their unit. To use [Anki Desktop](https://apps.ankiweb.net/) instead, import `review.txt` into a new deck, choose the Basic note type, and check the preview for Front, Back and Tags. The deck uses Anki's [text import headers](https://docs.ankiweb.net/manual/importing/text-files). Choose a duplicate handling rule that preserves personal edits. Use one scheduler at a time. The reader has no access to an Anki collection.

## Reactive notebooks

For subjects where a parameter changes an observable result, [marimo](https://docs.marimo.io/getting_started/quickstart/) can make a prediction testable. Give a concrete case, require a prediction before showing the plot, label units, supply an equivalent table, and ask what could disprove the explanation. Provide one command for a trusted local notebook and verify its cells, including edge values. Use `marimo check --strict labs` and exercise it as a script.

For a course using marimo 0.26.1, a project can put these [AI settings](https://docs.marimo.io/api/configuration/) in its own `pyproject.toml`.

```toml
[tool.marimo.ai]
mode = "ask"
rules = "Ask for a prediction. Offer one hint at a time. Wait for an attempt. Leave the final solution to the learner."
```

Check settings in the installed version. Keep an assistant optional. A [configured provider](https://docs.marimo.io/guides/configuration/llm_providers/) can receive notebook context even when edits are disabled. A hosted model may incur charges. Never bake keys or transcripts into a shared project.
