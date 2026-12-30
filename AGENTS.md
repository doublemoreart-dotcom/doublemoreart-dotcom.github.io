# Repository guidance

- This repository owns only the homepage at `https://dinopeng.com/`, the experiments page at `https://dinopeng.com/experiments/`, and the historical pages in the root folder.
- Each project publishes from its own repository at `https://dinopeng.com/<repository>/`. Do not add project folders, project sync workflows, or tests for other projects here.
- Merging to `main` publishes the site. Ask the user before merging.
- Do not edit the `ai_industry_penetration*.html` pages; they only keep old addresses working.
- Do not add or change `CNAME` unless the user asks for a domain change.
- Run `npm test` after changing any file.
