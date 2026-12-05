# Contributing to RelayMesh

## Workflow
1. Fork or branch from `main` using descriptive prefixes (`feat/`, `fix/`, `refactor/`, `docs/`, `test/`).
2. Keep every commit atomic and logical with Conventional Commits (`feat(scope): ...`).
3. Never commit secrets, `.env*` files, or real customer logs.
4. Run all verification suites before opening a PR:
   ```bash
   npm test
   npm run build
   ```
