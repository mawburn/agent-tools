# Controls

Pick the first that fits:

1. what the user or the `notes` setting names
2. the project's own tool for driving the product, if it has one
3. Playwright's command line, for anything in a browser
4. a terminal, for command-line tools
5. reading, for documents

For 1 and 2, read the tool's help, try it, and write the commands that testers need in the brief. Leave out any command that shows more than a user could see.

## Playwright

Check for it with `playwright-cli --version`, then `npx --no-install playwright-cli --version`. If neither works, ask the user before you install it: `npm install -g @playwright/cli`. If only the second works, write it out in full everywhere below, also in the brief: `npx --no-install playwright-cli -s=dana ...`.

**You open the browsers, not the testers.** Open one session for each tester and one named `checker`. Set these two variables for that command only:

| Variable | Value |
|---|---|
| `PLAYWRIGHT_MCP_OUTPUT_DIR` | `<run>/testers/<name>/browser`, so its files stay out of the project |
| `PLAYWRIGHT_MCP_VIEWPORT_SIZE` | `1280x860`, or the size that the user cares about |

```sh
playwright-cli -s=dana open --browser=chrome --idle-timeout=0 http://localhost:3000
```

Use `--browser=msedge` if there is no Chrome. Sessions share no cookies or storage. A session forgets everything when it is closed, so leave it open until the interviews are done.

Try each of these in the `checker` session, then put the ones that work in the brief:

| Command | What it does |
|---|---|
| `playwright-cli -s=<you> --raw eval "() => document.body.innerText"` | The text on the page. The cheapest look. Use `eval` for nothing else |
| `playwright-cli -s=<you> snapshot` | The text, plus a ref such as `e15` for everything you can use |
| `playwright-cli -s=<you> screenshot --filename=<your folder>/shots/7.png` | A picture. Open the file to see it |
| `playwright-cli -s=<you> click e15` | Also `dblclick`, `hover`, `check`, `uncheck`. Instead of a ref, `"getByRole('button', { name: 'Save' })"` works too |
| `playwright-cli -s=<you> fill e15 "text"` | Fill in a field. `select e15 "value"` for a list, `upload <file>` for a file |
| `playwright-cli -s=<you> drag e15 e20` | Drag one thing onto another |
| `playwright-cli -s=<you> press Enter` | A key. `type "text"` types into the field that has the focus |
| `playwright-cli -s=<you> mousemove 300 200` | Then `mousedown`, `mouseup` or `mousewheel 0 400`. For drawings, maps and games, where there are no refs |
| `playwright-cli -s=<you> reload` | Also `go-back`, `go-forward` and `resize 390 844` |
| `playwright-cli -s=<you> dialog-accept` | Answer a browser dialog. `dialog-dismiss` for no |

Join commands with `&&` to send several steps as one action. A picture drawn by code has no text, so testers need screenshots there. Raise their limit or expect less ground covered.

Leave `run-code`, `requests`, `console`, `route` and the storage commands out of the brief. They show what a user cannot see. The checker may use them.

## Command-line tools

Give each tester an empty folder or a copy of the sample data, and the command's name. The brief allows that command, its own help, and ordinary commands for looking at files in that folder.

Keep every run inside that folder. If the tool can reach further, such as a server, an account or the rest of the disk, tell the user before you start.

## Documents

Give the page or file as a reader would get it. The job is to follow it, not to proofread it: do each step exactly as written, in a folder of their own, and note where it leaves them guessing. One page read or one step tried counts as one action.
