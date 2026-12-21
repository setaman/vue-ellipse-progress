# Contributing

Feel free co contribute to this small project, whenever you see a bug, have a question or know how to improve the component.

## Issues

Have you seen a bug or want to suggest a new feature? Let's discuss it in an issue. I prefer issues to PRs, because
issues help us to organize ourselves better and finally decide if a PR is necessary and who should be responsible for it.
In this way we can avoid unnecessary effort.

## Pull requests (PRs)

In a PR you can implement new features, fix a bug, improve the documentation or just add a new cool example to the demo site.
However, before you submit your pull request consider the following guidelines:

- I recommend that you submit an issue first to discuss your intentions.
- When issuing PRs that change **code**, make your changes in a new git branch based on **`dev`**. Do not merge any
  code changes in the `master`!
- Your commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) specification.
- Code is formatted with Oxfmt and linted with Oxlint (`pnpm check`, or `pnpm check:fix` to fix what can be fixed).
  A pre-commit hook runs the checks on the files you commit. The repository was reformatted once; to hide that
  commit in `git blame` run `git config blame.ignoreRevsFile .git-blame-ignore-revs`.
  If your clone was set up before the hooks moved from Husky to `.vite-hooks`, run `pnpm exec vp hooks enable
   --replace-husky` once, otherwise the old hooks path stays and no hook runs.
- Use Node 22.22.1, 24.11 or 26 and newer (Vite+ and its commit hook do not run on 23, 25 or older versions) and [pnpm](https://pnpm.io); `pnpm install` sets everything up.
- Types are checked with TypeScript 7 (`pnpm typecheck`, which is `tsc --noEmit --runExternalCode`). `.vue` files are
  read through the `@vue/content-mapper` package named in `tsconfig.json`; it replaces `vue-tsc`, which does not run on
  TypeScript 7. It runs three configurations: `tsconfig.json` for the library sources, `tsconfig.node.json` for
  `vite.config.ts`, the scripts in `build/` and `tests/helper.js`, and `tests/types/tsconfig.json` for the type tests.
  All sources in `src` are TypeScript; `tests/helper.js` and the unit tests are still JavaScript. `vp check` does not type-check yet (ADR 0004).
  In the editor, the Vue extension keeps working on TypeScript 6 until the Vue Language Tools 4 editor tooling is
  released (ADR 0004); `pnpm typecheck` is the authority.
- Before submitting run `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:dist`, `pnpm test:types`, `pnpm publint` and `pnpm attw`.
- Run the full unit test suite before submitting and make sure all tests pass.
- If the PR introduces a new feature or fixes an issue, please add/update/extend the appropriate test case. Also, make sure to update
  the documentation.
- Do not forget compatibility. When adding new features, please test them (if possible) in different browsers (Chrome, Firefox, Safari...)
  on different platforms (Android, IOS...).

If your PR satisfies all points, I will merge it into the `dev` branch, test the introduced changes live on the demo page
and finally release a new stable version.

I thank you in advance for your contribution!
