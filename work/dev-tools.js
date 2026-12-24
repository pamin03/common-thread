(() => {
  const revision = document.currentScript.dataset.revision;
  const url = new URL(location.href);
  const requestedDate = url.searchParams.get('date') || '';
  const parsedDate = new Date(`${requestedDate}T00:00:00Z`);
  const utcToday = new Date().toISOString().slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
    && Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === requestedDate
    ? requestedDate
    : utcToday;

  window.COMMON_THREAD_DEV = { date };

  const tools = document.createElement('details');
  tools.open = true;
  tools.className = 'dev-tools';
  tools.innerHTML = `
    <summary>Development preview</summary>
    <form>
      <label for="dev-date">Puzzle date (UTC)</label>
      <input id="dev-date" name="date" type="date" required>
      <button type="submit">Load date</button>
      <button id="dev-today" type="button">Today</button>
      <button id="dev-reset" type="button">Reset this day</button>
    </form>`;
  document.querySelector('.site-shell').after(tools);
  const dateInput = tools.querySelector('#dev-date');
  dateInput.value = date;
  tools.querySelector('form').onsubmit = event => {
    event.preventDefault();
    url.searchParams.set('date', dateInput.value);
    location.assign(url);
  };
  tools.querySelector('#dev-today').onclick = () => {
    url.searchParams.delete('date');
    location.assign(url);
  };

  async function checkForChanges() {
    try {
      const response = await fetch('/_dev/revision');
      if (response.ok && await response.text() !== revision) {
        location.reload();
        return;
      }
    } catch {
      // Keep checking if the dev server is temporarily offline.
    }
    setTimeout(checkForChanges, 1000);
  }
  if (revision) setTimeout(checkForChanges, 1000);
})();
