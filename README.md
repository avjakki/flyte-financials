# Flyte Financials

Personal investment research site by Avaneesh Jakkireddy: https://flytefinancials.com

Not investment advice. Not a fund, firm or registered adviser.

## Layout

- `index.html`: page markup and small behaviour scripts
- `assets/css/site.css`: all styles
- `assets/js/data-*.js`: data (`PROOF`, `MYV` holdings, `RPT` reports, `STRAT` strategies); edit these to update numbers
- `assets/js/app.js`, `reports.js`, `strategies.js`: rendering
- `assets/img/`: logos (Flyte Financials, Fundamentals, Systematic, Syft), favicon
- `docs/bmad/`: project brief, PRD, UX spec, architecture, stories and QA gate

After editing a file in `assets/`, change its `?v=` value in `index.html` so browsers pick up the new version.
