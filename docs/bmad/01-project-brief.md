# Project brief (Analyst)

**Product:** Flyte Financials, https://flytefinancials.com
**Owner:** Avaneesh Jakkireddy
**Date:** 2026-12-22

## Problem
Younger investors rarely see how real stock research is done. Most public research is either behind a paywall or written for professionals. Flyte Financials shows the full process in plain English: what a business does, what it could be worth and what could go wrong.

## Goals
1. Explain investing in plain terms.
2. Show the research process end to end (fundamental reports and tested trading rules).
3. Present the author credibly to recruiters and programs in investment management.

## Audiences
| Audience | What they need | Where they go |
|---|---|---|
| Students and new investors | Plain explanations, a worked example | Home, Fundamentals, a report |
| Recruiters and program staff | Who the author is, quality of the work, in under a minute | Home, About, one report |
| Returning readers | What changed: prices, targets, results | Price targets table, Performance |

## Constraints
- Static site on GitHub Pages with no build step. It must keep working as a plain `index.html`.
- One author maintains it by hand, so updates must be quick and low-risk.
- Compliance: no advice, no solicitation, disclosures always reachable.

## Current state (audit findings)
- **Design:** an institutional theme shipped on 2026-12-22. The CSS still has several layers of overrides.
- **Size:** one 548 KB HTML file. About 400 KB of it is inline data (reports 222 KB, holdings 112 KB, strategies 37 KB, proof points 19 KB), downloaded and parsed on every visit and never cached on its own.
- **Discoverability:** no canonical URL, incomplete Open Graph tags (no description, URL or type; image path is relative), no Twitter card, no structured data.
- **Accessibility:** no `<main>` landmark or skip link. Nav doesn't announce the current page. The page title never changes between views.
- **Resilience:** with JavaScript off, the page shows empty holdings and buy-list areas with no explanation.
- **Dead code:** the dropdown-menu script and its CSS target markup that no longer exists.

## Success measures
- A link shared on LinkedIn or iMessage shows a title, description and image.
- Keyboard and screen-reader users can skip to content and know which view they're on.
- The HTML document is under 100 KB, with data cached separately.
- The rendered content is unchanged after the refactor (verified by DOM comparison).
