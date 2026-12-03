# April Zhang — personal site

Live at **https://a-zhang0.github.io/**. A small static site with a "personal library" theme:
plain HTML, CSS and JavaScript, no build step and no dependencies.

## Pages

| File | What's on it |
| --- | --- |
| `index.html` | Title-page hero (the cover swings open once per visit), what I'm up to, and a bookshelf of projects that open like books |
| `projects.html` | Every project as a chapter, with filter chips and a live k-means demo in the MNIST chapter |
| `about.html` | Experience and leadership timelines (traced by a skate line as you scroll), favorite books, skills |
| `contact.html` | Library-card contact details and the resume link |

Shared files: `styles.css` (all styling, colors are CSS variables at the top), `script.js`
(all interactions), `favicon.svg`, and `assets/` for images. `assets/og-image.jpg` is the preview
image shown when the site is shared on LinkedIn, iMessage, etc.

## Common edits

- **Add a project:** copy an `<article class="project">` block in `projects.html`, give it a new
  `id`, a chapter number, and `data-cat` (any of `research ai hardware team coursework`). To put it
  on the homepage shelf too, copy one `<a class="spine">` in `index.html` and point its `href` at
  `projects.html#your-id`.
- **Change what I'm reading:** edit the `.pile` books in `index.html` and `about.html`, and the
  "Reading now" text in `script.js` (search for `isPile`).
- **Swap the resume:** replace `resume.pdf` with a file of the same name.

## Updating

Edit in GitHub's web editor (press `.` on the repo page) or locally, then commit to `main`.
GitHub Pages republishes within a minute or two. Animations respect the visitor's
"reduce motion" setting.
