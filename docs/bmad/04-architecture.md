# Architecture (Architect)

## Before
```
index.html (548 KB)
├─ <style>            55 KB, several override layers
├─ <script> PROOF     19 KB data
├─ <script> app       34 KB renders holdings, buy list, tables
├─ <script> MYV      112 KB holdings and buy-list data
├─ <script> RPT      222 KB report data
├─ <script> reports   31 KB report dialog
├─ <script> STRAT     37 KB strategy data
└─ <script> ...       small helpers (view router, progress bar, footnotes)
```

## After
```
index.html                 markup and the small behaviour scripts
assets/css/site.css        all styles, unchanged order
assets/js/data-proof.js    window.PROOF
assets/js/app.js           holdings, buy list and table rendering
assets/js/data-myv.js      window.MYV
assets/js/data-rpt.js      window.RPT and window.RCSV
assets/js/reports.js       report dialog
assets/js/data-strat.js    window.STRAT
assets/js/strategies.js    strategy dialog
```

## Decisions
- **Classic blocking `<script src>`, same order as before.** Several scripts run during parsing (MutationObservers, renderers that look up elements by ID), so `defer` or `async` would change behaviour. Keeping the order and blocking semantics makes the change behaviour-neutral. The win is caching and maintainability, not parse order.
- **Cache busting:** every asset URL carries `?v=<short content hash>`. GitHub Pages sends `max-age=600`, so a new deploy is picked up within 10 minutes and unchanged files stay cached.
- **No build step:** extraction is a one-time refactor. From now on, data files are edited directly.
- **Remove dead code:** the dropdown-menu script targets `nav .dd`, which no longer exists, so it is removed.
- **CSS consolidation is deferred.** Collapsing the override layers needs a visual regression suite. Moving the CSS to its own file makes that later work straightforward.

## Risks
| Risk | Mitigation |
|---|---|
| A script depends on inline position | Same order and blocking load; verify with a DOM comparison across 9 views |
| Stale cache after an update | `?v=` content hash on every asset |
| `file://` preview breaks | Relative paths only |
