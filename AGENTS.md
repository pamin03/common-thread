# Common Thread

Common Thread is a buildless daily trivia and deduction game.
See README.md for game rules and the puzzle publishing workflow.

## Where to make changes

- Edit index.html, styles.css, app.js, and puzzles.js at the repo root.
- Treat dist/ as generated output. Regenerate it with npm run build.
- Follow existing HTML, CSS, and JavaScript patterns. Keep the game
  buildless unless the task explicitly changes the architecture.

## Local development

- Run npm run dev and open http://127.0.0.1:8000/.
  No dependency installation is needed.
- Use /?date=2026-12-24 for a repeatable preview. Use Reset this day
  to replay it. Preview progress is separate from player progress.

## Puzzles and player progress

- Keep unpublished drafts in puzzles-private/. Everything in puzzles.js,
  including answers and hints, is visible to players.
- Keep puzzle IDs stable. Flag changes to bank size or order because
  they can change the daily selection and reset progress.
- Preserve UTC day boundaries and existing browser saves unless the
  task calls for changing them.

## Verification

- For a draft, run npm run puzzles:check -- puzzles-private/<file>.json.
- For changes to published files, run npm run build. It also validates
  the published puzzle bank.
- For gameplay changes, play through the affected flow in preview.
  Reload to check saved progress. Check scoring, hints, bonus rounds,
  and spoiler-free sharing when relevant.
- For layout changes, check narrow and wide browser windows.
- Report which checks ran and anything you couldn't verify.
