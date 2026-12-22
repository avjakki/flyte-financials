# Stories (Scrum Master)

Each story is small enough to ship and verify alone. QA results are in [06-qa-gate.md](06-qa-gate.md).

## S1: Rich link previews and search metadata (FR6, FR7)
As a reader sharing the site, I want the link to show a proper preview so that it looks credible.
- [x] `link rel=canonical` points to https://flytefinancials.com/
- [x] `og:type`, `og:url`, `og:description`, `og:site_name`, absolute `og:image` with its dimensions
- [x] `twitter:card=summary_large_image`
- [x] JSON-LD `WebSite` and `Person` (name, school, LinkedIn)

## S2: Landmarks, skip link and current-view state (NFR1, FR8)
As a keyboard or screen-reader user, I want to skip the nav and know which view I'm on.
- [x] Skip link is the first focusable element and is visible on focus
- [x] Content is wrapped in `<main id="main">`, and nav has `aria-label="Primary"`
- [x] Active nav link has `aria-current="page"`
- [x] `document.title` updates on each view change
- [x] Logo images have `width` and `height`
- [x] Back to top respects reduced motion

## S3: Split the single file into cacheable assets (NFR2, NFR3)
As the maintainer, I want styles and data in their own files so that updates are safer and repeat visits are faster.
- [x] CSS moved to `assets/css/site.css`
- [x] Data and large scripts moved to `assets/js/*`, in their original order
- [x] Every asset URL has a `?v=` content hash
- [x] `index.html` is under 100 KB

## S4: No-JavaScript notice (FR9)
- [x] A `<noscript>` banner explains what needs JavaScript and links to About and disclosures

## S5: Remove dead code
- [x] Unused dropdown-menu script removed
