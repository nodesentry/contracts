# Contributing

These schemas describe an API that runs elsewhere. A schema change only works together with a change to that API, so open an issue before you write one. Fixes to docs, types and tests can go straight to a pull request. Report vulnerabilities as described in [SECURITY.md](SECURITY.md), not in an issue.

You need Node.js 26 and pnpm.

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

CI runs the same commands. Keep each pull request to one concern, based on `main`, and add a test for a change in behavior.

By contributing, you agree that your work is released under the [MIT license](LICENSE).
