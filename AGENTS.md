# GPURack3D

- Keep the README in English. Update both homepage locale files when changing interface text.
- Accumulate local edits under one Unreleased entry in src/pages/changelog/index.html. Preserve numbered releases.
- Run `node scripts/build.cjs` and `./scripts/deploy.sh check` for local previews. After user confirmation, finalize the dated version and run `node scripts/revision.cjs record` before committing.
- Use `node scripts/preview.cjs` for local testing. Keep deployment settings outside the repository.
- Enable the hooks described in README.md. Never commit credentials, private hostnames or operational notes.
