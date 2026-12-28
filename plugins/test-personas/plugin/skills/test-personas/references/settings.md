# Settings

No file is needed. Without one, these defaults hold:

```json
{
  "testers": 3,
  "model": "sonnet",
  "effort": "medium",
  "actions": { "skim": 20, "standard": 60, "deep": 150 },
  "askLater": true
}
```

Create or change a file only when the user asks to change a default. A file holds only what differs.

| Setting | |
|---|---|
| `testers` | How many, or a list of persona names: `["kenji", "rowan"]` |
| `model`, `effort` | For testers and the checker, unless a persona sets its own |
| `actions` | The most actions a tester may take at each depth |
| `askLater` | `true`: testers can be woken for questions later, and long tests stop for a cost check. `false`: the test runs unattended as a workflow, and later questions are answered from notes only |
| `notes` | Optional, in plain English: how to start or control the product when the project does not make it clear, such as `"Start it with make demo. Use tools/remote.js, not Playwright."` |

What wins, first to last:

1. what the user says for this test
2. the persona's own depth, model and effort
3. `.test-personas/settings.json` in the project
4. `~/.test-personas/settings.json`
5. the defaults above
