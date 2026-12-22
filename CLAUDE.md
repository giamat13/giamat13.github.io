# giamat13.com

## Everything is automatic
Anything derived per project (category, title, live site, search data and similar) must be computed by the nightly script (`scripts/build.mjs`), so a new repo works with no manual step.
Manual files (`categories.json`, `names.json`, `thumbs.json`) are only for optional exceptions that override the automatic result. Never require an entry per project.
