# Product requirements (PM)

Source: [01-project-brief.md](01-project-brief.md)

## Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| FR1 | Home explains the site's purpose and both divisions, and links to each. | Must (met) |
| FR2 | Fundamentals shows price targets, holdings and the buy list. Each name opens a full report. | Must (met) |
| FR3 | Systematic shows the five tests and every strategy, each with a full report. | Must (met) |
| FR4 | Performance, About and Sources are reachable from the nav on every view. | Must (met) |
| FR5 | Disclosures are reachable from every view. | Must (met) |
| FR6 | Shared links render a rich preview (title, description, image). | Must |
| FR7 | Search engines receive a canonical URL and structured data describing the author and the site. | Should |
| FR8 | The browser tab title reflects the current view or report. | Should |
| FR9 | Without JavaScript, readers get a clear notice and can still read About and disclosures. | Should |

## Non-functional requirements
| ID | Requirement |
|---|---|
| NFR1 | Accessibility: WCAG 2.2 AA basics, including a skip link, landmarks, `aria-current` in nav, visible focus and reduced motion respected. |
| NFR2 | Performance: HTML document under 100 KB; CSS and data cacheable as separate files; images have intrinsic sizes. |
| NFR3 | Maintainability: styles in one stylesheet file, and each data set in its own file so updating prices doesn't mean editing page markup. |
| NFR4 | Zero regressions: rendered text for every view must match the pre-change baseline. |
| NFR5 | Hosting: stays a static GitHub Pages site with no build step. |

## Out of scope
- Rewriting content or changing numbers.
- A framework or bundler migration.
- Recoloring the logo asset.
