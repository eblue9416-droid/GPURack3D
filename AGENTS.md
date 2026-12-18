# GPURack3D

- Keep the README in English. Update both homepage locale files when changing interface text.
- Add a dated release entry with a unique data-version at the top of src/pages/changelog/index.html for each revision. Preserve previous entries.
- Run `node scripts/build.cjs`, `node scripts/revision.cjs record`, then `./scripts/deploy.sh check`.
- Use `node scripts/preview.cjs` for local testing. Keep deployment settings outside the repository.
- Enable the hooks described in README.md. Never commit credentials, private hostnames or operational notes.
