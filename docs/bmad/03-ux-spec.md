# UX specification (UX Expert)

## Information architecture
The site is a single page with six views, switched by URL hash (`body[data-v]`):

| View | Hash | Contents |
|---|---|---|
| Home | `#top` | Purpose, two division cards, disclosure note |
| Fundamentals | `#fundamentals` | Price targets, holdings, buy list |
| Systematic | `#systematic-desk` | Five tests, strategy cards |
| Performance | `#performance` | Division and combined estimates |
| About | `#about-me` | Author, why Flyte |
| Sources | `#sources` | Numbered references |

Reports open as a full-screen dialog (`#report-TICKER`, `#strategy-ID`) over the current view.

## Visual language
Shipped on 2026-12-22:
- Navy surfaces, with blue for Fundamental Equity and teal for Systematic Strategies.
- Source Serif 4 for headings and Geist for text.
- Cards with a 10px radius, a 1px border and a soft shadow in light mode only.
- Small uppercase labels for kicker lines and table headers.

## Interaction and accessibility requirements
1. **Skip link:** the first focusable element is "Skip to content". It is visible on focus and jumps to `<main>`.
2. **Landmarks:** `<nav aria-label="Primary">`, a single `<main id="main">` and `<footer>`.
3. **Current view:** the active nav link gets `aria-current="page"` as well as its visual underline.
4. **Tab title:** `View · Flyte Financials` (for example, `Fundamentals · Flyte Financials`). Home keeps the full title.
5. **Images:** each logo has `width`/`height`. Decorative copies keep `alt=""`.
6. **No-JS notice:** a short banner explains that the interactive tables need JavaScript and links to About and disclosures.
7. **Motion:** existing `prefers-reduced-motion` rules stay, and smooth "back to top" scrolling respects them.
