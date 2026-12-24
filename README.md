# Common Thread

A buildless prototype of a daily trivia and deduction game.

## Develop locally

Run `npm run dev` from this folder in your terminal, then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). On macOS, `npm run dev -- --open` also opens the game in your default browser. Keep the terminal running while you work. The server uses Node.js and needs no dependency installation. It reloads the browser when you save changes to the game files. If port 8000 is busy, use `PORT=8001 npm run dev` and open the URL printed in the terminal.

If you have local design mockups in `work/mockups/`, open the [design preview](http://127.0.0.1:8000/designs) on the same server.

Open the **Development preview** controls to load any UTC puzzle date, return to **Today**, or **Reset this day** to replay the selected featured puzzle and its bonus rounds. For a repeatable preview, bookmark a URL such as [http://127.0.0.1:8000/?date=2026-12-24](http://127.0.0.1:8000/?date=2026-12-24). Preview progress is saved separately for each UTC date and is independent of regular player progress.

To test without a server, open `index.html` directly and append `?dev=1` to its `file://` URL. The date and reset controls work in this mode. Refresh the page after saving edits. Whether progress survives a refresh depends on how your browser handles local file storage.

To see the player view, open `index.html` directly.

## Publish the site

Run `npm run build` and point your static host at `dist/`. The build validates the published puzzle bank and copies only `index.html`, `styles.css`, `app.js`, and `puzzles.js`. Keep the source in Git and generate `dist/` during deployment.

Keep unpublished drafts in `puzzles-private/` and any credentials in your host's secret settings. Git ignores the draft folder, common local credential files, and design mockups. The static game sends its entire published puzzle bank to the browser, including answers and hints. To keep future answers hidden after launch, store the bank on a server and validate guesses there.

## Manage puzzles

1. Create a JSON file for a new puzzle in `puzzles-private/`. Copy an object from `puzzles.js` as a template. Give it a unique, stable `id`, choose `phrase`, `action`, or `theme` for its `kind`, and write four `[question, answer]` pairs. Set `connection` to the solution, `accepted` to alternate guesses, and fill in the `hint` and `explanation`.
2. Run `npm run puzzles:check -- puzzles-private/my-puzzle.json`. The check covers the draft's structure and catches IDs already in use. Review the questions and accepted guesses before publishing.
3. When the puzzle is ready to be public, append its object to the array in `puzzles.js` and run `npm run puzzles:check` again. Use the development date picker to play through the updated bank. Adding, removing, or reordering entries can change that day's selection and reset progress, so publish bank changes at a UTC day boundary when possible.

## How the game works

Each UTC day selects the same featured puzzle and four optional bonus puzzles for every player from a curated 24-puzzle library. The selection mixes phrase links, shared properties or actions, and thematic associations.

Players get two tries per trivia question. A correct answer earns 100 points. The answer becomes visible when players answer correctly, choose to reveal it, or use both tries.

Players can guess the connection at any time and get two connection guesses per round. A correct guess earns a 1,000-point bonus with zero answers visible and 850, 700, 550, or 400 points with one through four answers visible. Once all four answers are visible, players with at least one guess left can choose to get a hint. Using the hint lowers the connection bonus to 250 points and keeps any remaining guesses. A second wrong connection guess or a skip ends the round. Players keep any trivia points they earned.

The featured puzzle is worth up to 1,000 points, and the four optional bonus puzzles are worth up to 4,000 more. Progress is saved in browser local storage, and players can share the featured result without spoilers.

The revised puzzle library uses a new save format, so progress from the earlier local prototype starts fresh.

The current library repeats puzzles across days. Browser local storage is device-specific.
