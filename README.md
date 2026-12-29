# April Zhang — personal site

Live at **https://a-zhang0.github.io/**. The whole site is a cute 2000s-style desktop,
"april.os": polka-dot wallpaper, desktop icons, draggable windows, a taskbar and a start menu.
Plain HTML, CSS and JavaScript with no build step.

## What's where

Everything lives in `index.html`. Each window is a `<section class="win" id="...">`:

| id | window |
| --- | --- |
| `welcome` | hello!.txt: photo and intro |
| `reading` | now-reading player widget (book list is in `script.js`, search `BOOKS`) |
| `projects` | project arcade: seven cartridges, each a small playable version of the project |
| `stack` | tech stack as pancakes; the frying pan holds what is still being learned |
| `streets` | recording of the Intersection Company landing page concept, scrubbed by scrolling |
| `about` | profile tabs: skate-to-reveal, platformer, capsule machine, throwable pins (each tab has a "just read it" switch) |
| `books` | pop-up books; each spine's `data-book` is `title|author|status`, scenes are in `BOOK` in `toys.js` |
| `violin` | bowable four-string fingerboard with a song lesson |
| `kmeans` | k-means herding sheep |
| `contact` | mail-style compose box (opens the visitor's email app) and links |

`data-x`, `data-y` (percent of the desktop) and `data-w` (pixels) set where a window first opens.
Links like `index.html#projects` open that window directly, and the old `projects.html`,
`about.html` and `contact.html` redirect there. On phones, the desktop becomes a home screen
and windows open full-screen.

The sticky note is a to-do list that ticks itself off (`data-todo` in `index.html`, `tickOff` in `toys.js`).

The toys are in `toys.js` and `toys.css`. They read their text from `index.html`, so editing a job,
role or skill there updates the game too. `digits.js` holds the 40 trained k-means centroids behind
the digit guesser. The x-ray button in the taskbar shows what is running in each window.

## Common edits

- **Add a project:** add an `<article data-doc="...">` in `.preview`, a `.cart` button with the same `data-file`, and a toy with that name in `CARTS` in `toys.js`.
- **Change the stack or learning list:** edit `.layer` articles and `.pan-in` buttons in `index.html`.
- **Change current reads:** edit `BOOKS` in `script.js` and the `dots` spines in the bookshelf (a new book also needs a scene in `BOOK`).
- **Add photos later:** put them in `assets/` and drop an `<img>` into any window body.
- **Colors and fonts:** CSS variables at the top of `styles.css`.

Edit on GitHub (press `.` on the repo page) or locally, commit to `main`, and Pages
republishes in a minute or two.
