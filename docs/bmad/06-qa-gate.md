# QA gate (QA)

**Date:** 2026-12-22 · **Gate:** PASS, with one item checked by inspection only

## Method
- Headless Chrome rendered 9 views before and after the changes: `#top`, `#fundamentals`, `#systematic-desk`, `#performance`, `#about-me`, `#sources`, `#report-NVDA`, `#report-COST`, `#strategy-overnight`.
- **Regression:** compared the rendered DOM after the S3 asset split, and the visible text after all stories.
- **Console:** captured browser console output for every view.
- **Behaviour:** scripted checks for the skip link and tab titles.

## Results
| Story | Check | Result |
|---|---|---|
| S3 | Rendered DOM after asset split matches baseline, 9 of 9 views | PASS (byte-identical) |
| S3 | `index.html` size | PASS: 548 KB → 29.7 KB |
| S3 | Styles load from `assets/css/site.css` (visual check, Fundamentals) | PASS |
| All | Visible text matches baseline, 9 of 9 views | PASS |
| All | Console errors | PASS: none |
| S1 | Canonical, Open Graph, Twitter and JSON-LD present in `<head>` | PASS |
| S2 | One `<main>`, skip link, `nav[aria-label=Primary]`, `aria-current` on the active link | PASS |
| S2 | Skip link focuses the current view's heading without changing the view (Home → H1, Fundamentals → H2) | PASS |
| S2 | Tab titles, e.g. "Fundamental Equity · Flyte Financials", "NVDA · NVIDIA Corporation · Flyte Financials" | PASS |
| S2 | Logo `width`/`height` on all 4 images | PASS |
| S4 | `<noscript>` notice | INSPECTED ONLY: headless Chrome can't render with scripts off. Check by hand in a browser with JavaScript disabled. |
| S5 | Dropdown script removed; nav still works | PASS |

## Follow-ups (not blocking)
- Validate the link preview with LinkedIn Post Inspector after deploy (it caches old previews).
- Consolidate the layered CSS in `site.css` behind a screenshot regression suite.
- Recolor `wolf.webp` to the navy palette.
