# Maze JSON

One file is one JSON object: the page settings and a list of mazes. The JSON Schema is in [../schema.json](../schema.json).

## Document fields

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 80 characters | The heading on every page and the cover title. |
| `mazes` | yes | list, 1 to 60 | The mazes. See below. |
| `subtitle` | no | text, 120 | One line under the title. |
| `footer` | no | text, 120 | One line at the foot of every page. |
| `fields` | no | up to 3 labels, 24 characters each | Write-in lines such as `["Name", "Date"]`. Makes a worksheet. |
| `layout` | no | `1`, `2`, `4` or `6` | Mazes per page. Default `1`. |
| `solutions` | no | `end`, `page` or `none` | `end`: a section after the puzzles. `page`: a small solved copy at the foot of each page. Default `end`. |
| `cover` | no | true or false | Add a cover page, for a puzzle book. |
| `orientation` | no | `portrait` or `landscape` | Default `portrait`. |
| `theme` | no | `tomato`, `gazette`, `storybook`, `blueprint`, `arcade` | Default `tomato`. |
| `paper` | no | `a4` or `letter` | Default `a4`. |
| `lang` | no | language tag | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `labels` | no | object | The words the page prints: `start`, `finish`, `solution`, `solutions`, `easy`, `medium`, `hard`, `expert`. Set them to translate the page. |
| `$schema` | no | URL | Lets editors check the file. |

Any other field is an error.

## Maze fields

| Field | Required | What it holds |
| --- | --- | --- |
| `shape` | yes | `rectangle`, `circle`, `hexagon`, `heart`, `star` or `mask`. |
| `difficulty` | no | `easy`, `medium`, `hard` or `expert`. Sets the cell count. Default `medium`. |
| `seed` | no | A whole number or a short text. The same seed gives the same maze. Default: the position in the list, from 1. |
| `title` | no | A name printed above the maze. |
| `start`, `finish` | no | The labels of this maze. |
| `rings` | no | Circle only: rings around the centre, 3 to 24. Overrides the difficulty. |
| `columns`, `rows` | no | Rectangle only, 4 to 60. Overrides the difficulty. |
| `mask` | for `mask` | Text art, one string per row. `#` is a cell, `S` the start, `F` the finish, `.` or a space is empty. Up to 40 rows of 40 characters, in one connected piece. |

## Example

```json
{
  "title": "Rainy Day Maze Book",
  "cover": true,
  "layout": 2,
  "solutions": "end",
  "mazes": [
    { "shape": "circle", "difficulty": "easy", "seed": 12 },
    { "shape": "star", "difficulty": "hard", "seed": "umbrella" }
  ]
}
```

All text is escaped. HTML in a title shows as text; it never runs.
