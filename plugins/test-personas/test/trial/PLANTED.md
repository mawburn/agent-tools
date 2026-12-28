# What is planted in the trial page

Testers and the checker must not see this file. Copy only `index.html` to the folder they work in.

| | Planted bug | How it shows |
|---|---|---|
| 1 | The total does not go down when a tool is removed | Add two tools, remove one |
| 2 | The basket is lost on reload, although the page says it is saved | Add a tool, reload |
| 3 | A pickup date in the past is accepted | Any date before today |
| 4 | A wrong email says "Please enter your name." | Name filled in, email empty |
| 5 | Search minds upper and lower case | `drill` finds the drill, `Drill` does not |
| 6 | Pressing Confirm loan twice makes two loans | Double-click it |
| 7 | The Return button covers the loan's text | Only a screenshot shows it |

Not a bug: no more than three tools fit in one loan. The first page says so.
