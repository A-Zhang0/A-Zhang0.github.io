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
| `projects` | file-explorer of projects (sidebar folders filter by `data-cat`) |
| `about` | tabbed profile: about me, experience, leadership, skills badges |
| `books` | bookshelf; each spine's `data-book` is `title|author|status` |
| `violin` | four playable strings, synthesized in the browser |
| `kmeans` | tiny k-means toy from the MNIST class project |
| `contact` | mail-style compose box (opens the visitor's email app) and links |

`data-x`, `data-y` (percent of the desktop) and `data-w` (pixels) set where a window first opens.
Links like `index.html#projects` open that window directly, and the old `projects.html`,
`about.html` and `contact.html` redirect there. On phones, the desktop becomes a home screen
and windows open full-screen.

## Common edits

- **Add a project:** add a file button in `.files` and a matching `<article data-doc="...">` in `.preview`.
- **Change current reads:** edit `BOOKS` in `script.js` and the `dots` spines in the bookshelf.
- **Add photos later:** put them in `assets/` and drop an `<img>` into any window body.
- **Colors and fonts:** CSS variables at the top of `styles.css`.

Edit on GitHub (press `.` on the repo page) or locally, commit to `main`, and Pages
republishes in a minute or two.
