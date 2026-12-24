import { readFile } from 'node:fs/promises';

const bankFile = new URL('../puzzles.js', import.meta.url);
const kinds = ['phrase', 'action', 'theme'];
const counts = new Map(kinds.map(kind => [kind, 0]));
const ids = new Set();
const errors = [];
const isText = value => typeof value === 'string' && value.trim().length > 0;
const fields = ['id', 'kind', 'connection', 'accepted', 'explanation', 'hint', 'clues'];

function validate(records, label, countTowardDailyMix = false) {
  if (!Array.isArray(records) || records.length === 0) {
    errors.push(`${label} needs at least one puzzle.`);
    return;
  }
  records.forEach((puzzle, index) => {
    const location = `${label}, puzzle ${index + 1}`;
    if (!puzzle || typeof puzzle !== 'object' || Array.isArray(puzzle)) {
      errors.push(`${location} must be an object.`);
      return;
    }
    const { id, kind, accepted, clues } = puzzle;
    if (Object.keys(puzzle).some(field => !fields.includes(field))) {
      errors.push(`${location} has an unrecognized field.`);
    }
    if (typeof id !== 'string' || !/^[a-z][a-z0-9_]*$/.test(id)) {
      errors.push(`${location} needs an ID starting with a lowercase letter and using only lowercase letters, numbers, and underscores.`);
    } else if (ids.has(id)) {
      errors.push(`${location} uses a duplicate ID (${id}).`);
    } else {
      ids.add(id);
    }
    if (!counts.has(kind)) {
      errors.push(`${location} must use kind phrase, action, or theme.`);
    } else if (countTowardDailyMix) {
      counts.set(kind, counts.get(kind) + 1);
    }
    for (const field of ['connection', 'explanation', 'hint']) {
      if (!isText(puzzle[field])) errors.push(`${location} needs a non-empty ${field}.`);
    }
    if (!Array.isArray(accepted) || !accepted.every(isText)) {
      errors.push(`${location} needs an accepted array of alternate guesses. Use [] if there are none.`);
    }
    if (!Array.isArray(clues) || clues.length !== 4 ||
      !clues.every(clue => Array.isArray(clue) && clue.length === 2 && clue.every(isText))) {
      errors.push(`${location} needs exactly four [question, answer] pairs.`);
    }
  });
}

let bank;
try {
  const source = await readFile(bankFile, 'utf8');
  const assignment = source.match(/^(?:\/\/[^\n]*\n)*window\.COMMON_THREAD_PUZZLES\s*=\s*([\s\S]*);\s*$/);
  if (!assignment) throw new Error('Expected the puzzle array assignment.');
  bank = JSON.parse(assignment[1]);
} catch {
  console.error('Could not read puzzles.js. Keep the array valid JSON with double quotes and no trailing commas.');
  process.exit(1);
}

validate(bank, 'puzzles.js', true);
for (const [kind, count] of counts) {
  if (count < 2) errors.push(`puzzles.js needs at least two ${kind} puzzles for the daily mix.`);
}

for (const [index, file] of process.argv.slice(2).entries()) {
  const label = `Draft file ${index + 1}`;
  try {
    const draft = JSON.parse(await readFile(file, 'utf8'));
    validate(Array.isArray(draft) ? draft : [draft], label);
  } catch {
    errors.push(`${label} could not be read as JSON.`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  const summary = [...counts].map(([kind, count]) => `${count} ${kind}`).join(', ');
  console.log(`Validated ${bank.length} published puzzles (${summary}).`);
  if (process.argv.length > 2) console.log('Draft validation passed.');
}
