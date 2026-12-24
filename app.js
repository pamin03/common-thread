((startGame) => {
  const offlinePreview = location.protocol === 'file:' && new URLSearchParams(location.search).get('dev') === '1';
  if (offlinePreview) {
    const script = document.createElement('script');
    script.src = 'work/dev-tools.js';
    script.onload = startGame;
    script.onerror = startGame;
    document.head.append(script);
    return;
  }
  startGame();
})(() => {
  const puzzles = window.COMMON_THREAD_PUZZLES;
  const app = document.querySelector('#app');
  const help = document.querySelector('#help-dialog');
  const connectionScores = [1000, 850, 700, 550, 400];
  const connectionHintBonus = 250;
  const maxConnectionGuesses = 2;
  const triviaPoints = 100;
  const featuredMaximum = 1000;
  const bonusMaximum = 4000;
  const startDay = Date.UTC(2026, 10, 28);
  const dev = window.COMMON_THREAD_DEV;
  const today = dev?.date ?? new Date().toISOString().slice(0, 10);
  const puzzleDate = Date.parse(`${today}T00:00:00Z`);
  const dayNumber = Math.floor((puzzleDate - startDay) / 86400000) + 1;
  const dateLabel = document.querySelector('#puzzle-date');
  dateLabel.dateTime = today;
  dateLabel.title = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(puzzleDate);
  dateLabel.textContent = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(puzzleDate);
  const puzzleLabel = document.querySelector('#puzzle-label');
  const storagePrefix = dev ? 'common-thread:dev' : 'common-thread';
  const storageKey = `${storagePrefix}:v4:${today}`;
  const previousStorageKey = `${storagePrefix}:v3:${today}`;

  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function random(seed) { let x = seed; return () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(items, rng) { const list=[...items]; for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]];} return list; }
  function dailyPuzzles() { const rng=random(hash(today)); const kinds=['phrase','action','theme']; const quotas=[[2,2,1],[1,2,2],[2,1,2]][((dayNumber-1)%3+3)%3]; const chosen=kinds.flatMap((kind,i)=>shuffle(puzzles.filter(p=>p.kind===kind),rng).slice(0,quotas[i])); return shuffle(chosen,rng); }
  const set = dailyPuzzles();
  const fresh = () => ({ version: 4, date: today, ids: set.map(p => p.id), screen: 'intro', round: 0, clue: 0, answers: [null, null, null, null], triviaAttempts: [0, 0, 0, 0], connectionAttempts: 0, connectionFeedback: '', hintUsed: false, results: [] });
  let state;
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || localStorage.getItem(previousStorageKey)); state = saved && [3, 4].includes(saved.version) && saved.date === today && JSON.stringify(saved.ids) === JSON.stringify(set.map(p => p.id)) && Array.isArray(saved.answers) && saved.answers.length === 4 && Array.isArray(saved.results) && saved.results.length <= 5 ? saved : fresh(); } catch { state = fresh(); }
  if (state.version === 3) {
    state.results.forEach(result => {
      result.bonus = result.outcome === 'solved' ? connectionScores[(result.answers || []).filter(Boolean).length] : 0;
      result.points = result.trivia + result.bonus;
    });
    state.version = 4;
  }
  if (!Array.isArray(state.triviaAttempts) || state.triviaAttempts.length !== 4) state.triviaAttempts = [0, 0, 0, 0];
  if (!Number.isInteger(state.connectionAttempts)) state.connectionAttempts = 0;
  if (typeof state.connectionFeedback !== 'string') state.connectionFeedback = '';
  state.hintUsed = state.hintUsed === true;
  function save() { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {} }
  save();
  function esc(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function normalize(value) { return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
  const answerAliases = {check:['cheque'],print:['impression','imprint'],match:['tennis match','game'],telephone:['phone'],string:['strings'],cards:['card','playing cards'],picture:['image','drawing'],gun:['firearm'],plane:['airplane','aeroplane'],tree:['a tree'],human:['person'],ship:['boat'],fruit:['a fruit'],coffee:['a cup of coffee'],train:['railway train'],coat:['jacket'],cold:['common cold'],line:['a line'],ring:['a ring']};
  function correctTrivia(guess,answer) { const g=normalize(guess), a=normalize(answer); return g===a || (answerAliases[a]||[]).some(alias=>normalize(alias)===g); }
  function correctConnection(guess,puzzle) {
    const g = normalize(guess);
    if ([puzzle.connection,...puzzle.accepted].some(a => normalize(a) === g)) return true;
    if (puzzle.kind === 'phrase') {
      const anchor = normalize(puzzle.connection.replace(/_/g, ''));
      return g === anchor || (g.includes(anchor) && /\b(before|after|follow|follows|followed|precede|precedes|preceded|front|end|start|begin)\b/.test(g));
    }
    if (puzzle.kind === 'action') {
      const core = normalize(puzzle.connection).replace(/^things (you can |with )/, '');
      return g === core || g === `they have ${core}` || g === `they can be ${core}` || g === `you can ${core} them`;
    }
    return false;
  }
  function roundTrivia() { return state.answers.filter(a => a?.status === 'correct').length * triviaPoints; }
  function connectionBonus() {
    return state.hintUsed ? connectionHintBonus : connectionScores[state.answers.filter(Boolean).length];
  }
  function bonusScore() { return state.results.slice(1).reduce((sum, r) => sum + r.points, 0) + (state.screen === 'playing' && state.round > 0 ? roundTrivia() : 0); }
  function intro() {
    app.innerHTML = `<div class="question-card welcome-card">
      <h1 class="hero-title">Find the <em>common thread.</em></h1>
      <p class="lede">The fewer clues you need, the more points you earn.</p>
      <button class="button button-primary" id="start" type="button">Play today’s puzzle</button>
    </div>`;
    document.querySelector('#start').onclick = () => {
      state.screen = 'playing';
      save();
      render();
      document.querySelector('#trivia-0')?.focus();
    };
  }
  function threadTiles(puzzle, answers, { revealAll = false, justRevealed = -1 } = {}) {
    return puzzle.clues.map(([, word], i) => {
      const answer = answers[i]?.status || answers[i];
      const status = ['correct', 'incorrect', 'revealed'].includes(answer) ? answer : 'skipped';
      const visible = revealAll || status !== 'skipped';
      const appearance = visible ? status : 'hidden';
      const label = visible ? esc(`${word}, ${status}`) : `Clue ${i + 1} hidden`;
      return `<li class="thread-word is-${appearance}${i === justRevealed ? ' just-revealed' : ''}" aria-label="${label}">
        <span class="thread-word-number" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <span aria-hidden="true">${visible ? esc(word) : '?'}</span>
      </li>`;
    }).join('');
  }
  function answerControls(i) {
    return `<form class="trivia-form" data-trivia="${i}"><label class="form-label" for="trivia-${i}">Your answer</label><div class="input-row"><input class="guess-input" id="trivia-${i}" name="trivia" type="text" autocomplete="off" maxlength="60" placeholder="Type your answer" required><button class="button play-submit" type="submit" aria-label="Submit answer">Submit</button></div>${state.triviaAttempts[i] ? '<p class="try-again" role="status">Not quite. You have one more try.</p>' : ''}<button class="text-link reveal-button" type="button" data-reveal="${i}">Reveal answer</button></form>`;
  }
  function hintControl(puzzle) {
    if (state.hintUsed) {
      return `<p class="connection-hint"><strong>Hint</strong> ${esc(puzzle.hint)}</p>`;
    }
    return `<button class="text-link hint-button" id="get-hint" type="button">Get a hint <span>(Solve for ${connectionHintBonus} points instead of ${connectionScores[4]})</span></button>`;
  }
  function playing(justRevealed) {
    const puzzle = set[state.round];
    while (state.clue < 3 && state.answers[state.clue]) state.clue++;
    const allAnswered = state.answers.every(Boolean);
    const [question] = puzzle.clues[state.clue];
    const answeredCount = state.answers.filter(Boolean).length;
    const canUseHint = allAnswered && state.connectionAttempts < maxConnectionGuesses;
    app.innerHTML = `<div class="question-card">
        <p class="play-meta">${allAnswered ? 'All four clues collected' : `Question ${state.clue + 1} of 4`}</p>
        <h1 class="play-question">${allAnswered ? 'What’s the common thread?' : esc(question)}</h1>
        ${allAnswered ? '' : answerControls(state.clue)}
      </div>
      <section class="thread-section play-thread" aria-labelledby="thread-title">
        <div class="thread-heading">
          <h2 class="thread-label" id="thread-title">Find the common thread</h2>
          <span class="thread-count">${answeredCount} of 4 clues</span>
        </div>
        <ol class="thread-words" role="list" aria-label="Clues so far">${threadTiles(puzzle, state.answers, { justRevealed })}</ol>
        <div class="thread-branches" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        <form class="guess-panel" id="guess-form">
          <label class="form-label" for="guess">Guess the common thread at any time</label>
          <div class="input-row">
            <input class="guess-input" id="guess" name="guess" type="text" autocomplete="off" maxlength="80" placeholder="Type your guess" required>
            <button class="button guess-submit" type="submit">Guess</button>
          </div>
          ${state.connectionFeedback ? `<p class="try-again" role="status">${esc(state.connectionFeedback)}</p>` : ''}
          ${state.connectionAttempts ? '<p class="form-note">One guess left.</p>' : ''}
          ${canUseHint ? hintControl(puzzle) : ''}
        </form>
      </section>
      <button class="text-link skip-link" id="skip" type="button">${state.round ? 'Skip this bonus round' : 'Skip today’s puzzle'}</button>`;
    const advance = () => {
      const revealed = state.clue;
      if (state.clue < 3) state.clue++;
      state.connectionFeedback = '';
      save();
      render(revealed);
      (document.querySelector(`#trivia-${state.clue}`) || document.querySelector('#guess'))?.focus();
    };
    document.querySelectorAll('[data-trivia]').forEach(form => form.onsubmit = e => {
      e.preventDefault();
      const i = Number(form.dataset.trivia);
      if (i !== state.clue || state.answers[i]) return;
      const guess = form.elements.trivia.value.trim();
      if (!guess) return;
      if (correctTrivia(guess, puzzle.clues[i][1])) { state.answers[i] = { status: 'correct', guess }; advance(); }
      else if (state.triviaAttempts[i] === 0) { state.triviaAttempts[i] = 1; save(); render(); document.querySelector(`#trivia-${i}`)?.focus(); }
      else { state.answers[i] = { status: 'incorrect', guess }; advance(); }
    });
    document.querySelectorAll('[data-reveal]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.reveal);
      if (i !== state.clue || state.answers[i]) return;
      state.answers[i] = { status: 'revealed' };
      advance();
    });
    const hintButton = document.querySelector('#get-hint');
    if (hintButton) {
      hintButton.onclick = () => {
        const draft = document.querySelector('#guess').value;
        state.hintUsed = true;
        state.connectionFeedback = '';
        save();
        render();
        const guessInput = document.querySelector('#guess');
        guessInput.value = draft;
        guessInput.focus();
      };
    }
    document.querySelector('#guess-form').onsubmit = event => {
      event.preventDefault();
      const guess = document.querySelector('#guess').value.trim();
      if (!guess) return;
      if (correctConnection(guess, puzzle)) {
        finish('solved', guess);
        return;
      }
      state.connectionAttempts++;
      if (state.connectionAttempts >= maxConnectionGuesses) {
        finish('missed', guess);
        return;
      }
      state.connectionFeedback = allAnswered
        ? 'That’s not it.'
        : 'That’s not it. You can answer another question before you guess again.';
      save();
      render();
      document.querySelector('#guess').focus();
    };
    document.querySelector('#skip').onclick = () => finish('skipped', '');
  }
  function finish(outcome, guess) {
    const trivia = roundTrivia();
    const bonus = outcome === 'solved' ? connectionBonus() : 0;
    state.results.push({ id: set[state.round].id, outcome, guess, clues: state.clue + 1, answers: state.answers.map(a => a?.status || null), trivia, bonus, points: trivia + bonus });
    state.screen = state.round === 0 ? 'complete' : 'roundResult';
    save();
    render();
    document.querySelector('.result-title')?.focus();
  }
  function startBonus() {
    state.round = state.results.length;
    state.clue = 0;
    state.answers = [null, null, null, null];
    state.triviaAttempts = [0, 0, 0, 0];
    state.connectionAttempts = 0;
    state.connectionFeedback = '';
    state.hintUsed = false;
    state.screen = 'playing';
    save(); render();
    document.querySelector('#trivia-0')?.focus();
  }
  function resultHeading(result) {
    const headline = result.outcome === 'solved' ? 'You found the thread!' : result.outcome === 'missed' ? 'Out of guesses' : state.screen === 'roundResult' ? 'You skipped this bonus round' : 'You skipped today’s puzzle';
    return `<h1 class="result-title" tabindex="-1">${headline}</h1>`;
  }
  function resultReveal(puzzle, result) {
    return `<section class="result-thread" aria-labelledby="result-thread-label">
      <h2 class="thread-label" id="result-thread-label">The common thread</h2>
      <p class="result-explain"><strong>${esc(puzzle.connection)}.</strong> ${esc(puzzle.explanation)}</p>
      ${result.outcome === 'missed' ? `<p class="missed-guess">Your last guess: “${esc(result.guess)}”</p>` : ''}
      <ol class="thread-words" role="list" aria-label="Clues and results">${threadTiles(puzzle, result.answers, { revealAll: true })}</ol>
    </section>`;
  }
  function resultScore(result, maximum) {
    const suffix = maximum ? ` / ${maximum.toLocaleString()}` : '';
    const breakdown = [];
    if (result.trivia) breakdown.push(`${result.trivia} trivia points`);
    if (result.bonus) breakdown.push(`${result.bonus} thread points`);
    return `<p class="result-score"><strong>${result.points.toLocaleString()}${suffix} points</strong>
      ${breakdown.length ? `<span>${breakdown.join(' + ')}</span>` : ''}</p>`;
  }
  function roundResult() {
    const puzzle = set[state.round], result = state.results[state.round];
    const nextLabel = state.round === 4 ? 'See bonus results' : 'Next bonus round';
    app.innerHTML = `${resultHeading(result)}${resultScore(result)}${resultReveal(puzzle, result)}
      <button class="button button-primary" id="continue">${nextLabel}</button>`;
    document.querySelector('#continue').onclick = () => {
      if (state.round === 4) {
        state.screen = 'complete';
        save();
        render();
        document.querySelector('#bonus-results').focus();
      } else {
        startBonus();
      }
    };
  }
  function shareText() {
    const result = state.results[0];
    return `Common Thread #${Math.max(1,dayNumber)} · ${today}\n${result.answers.map(a => a==='correct'?'●':a?'○':'·').join('')} ${result.outcome==='solved'?'◆':'×'} · ${result.points.toLocaleString()}/${featuredMaximum.toLocaleString()}\n● correct answer · ○ answer revealed · · unplayed\n◆ thread found · × thread missed`;
  }
  async function shareResult() {
    const message = shareText();
    const status = document.querySelector('#share-status');
    const preview = document.querySelector('#share-preview');
    preview.hidden = true;
    status.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        status.textContent = 'Shared!';
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Result copied to clipboard.';
    } catch {
      preview.hidden = false;
      status.textContent = 'Select and copy your result below.';
    }
  }
  function complete() {
    const featured = state.results[0];
    const bonuses = state.results.slice(1);
    const bonusRows = bonuses.map((r,i) => `<div class="summary-row"><span class="round-num">${String(i+1).padStart(2,'0')}</span><span class="round-name">${esc(set[i+1].connection)}<small>${r.trivia} trivia points + ${r.bonus} thread points</small></span><strong>${r.points.toLocaleString()}</strong></div>`).join('');
    app.innerHTML = `<section class="daily-result" aria-label="Daily puzzle result">
      ${resultHeading(featured)}
      ${resultReveal(set[0], featured)}
      ${resultScore(featured, featuredMaximum)}
      <div class="result-actions">
        <button class="button button-secondary" id="share">Share result</button>
        ${bonuses.length < 4 ? `<button class="button button-primary" id="bonus">${bonuses.length ? 'Continue bonus rounds' : 'Play bonus rounds'}</button>` : ''}
      </div>
      <p id="share-status" class="notice" role="status"></p>
      <div class="share-box" id="share-preview" aria-label="Spoiler-free share result" hidden>${esc(shareText())}</div>
      ${bonuses.length ? `<section class="bonus-section" aria-labelledby="bonus-results">
        <h2 id="bonus-results" tabindex="-1">Bonus rounds</h2>
        <div class="summary-list">${bonusRows}</div>
        <p class="bonus-score">Bonus rounds total: ${bonusScore().toLocaleString()} / ${bonusMaximum.toLocaleString()}</p>
      </section>` : ''}
    </section>`;
    document.querySelector('#share').onclick = shareResult;
    const bonus = document.querySelector('#bonus'); if (bonus) bonus.onclick = startBonus;
  }
  function render(justRevealed) {
    if (state.screen === 'roundResult' && state.round === 0 && state.results[0]) {
      state.screen = 'complete';
      save();
    }
    const inRound = state.screen === 'playing' || state.screen === 'roundResult';
    puzzleLabel.textContent = inRound && state.round > 0 ? `Bonus round ${state.round} of 4` : 'Daily puzzle';
    if (state.screen === 'intro') intro();
    else if (state.screen === 'playing' && state.round < 5) playing(justRevealed);
    else if (state.screen === 'roundResult' && state.results[state.round]) roundResult();
    else if (state.screen === 'complete' && state.results.length >= 1) complete();
    else { state = fresh(); save(); render(); }
  }
  document.querySelector('#help-button').onclick = () => help.showModal();
  document.querySelector('#close-help').onclick = document.querySelector('#got-it').onclick = () => help.close();
  document.querySelector('#dev-reset')?.addEventListener('click', () => {
    state = fresh();
    save();
    render();
    document.querySelector('#start').focus();
  });
  render();
});
