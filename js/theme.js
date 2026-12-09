(() => {
  const key = 'otsyuda-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  const root = document.documentElement;
  function refresh() {
    const dark = choice === 'dark' || (choice !== 'light' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('#theme-toggle')?.setAttribute('aria-pressed', String(dark));
  }
  refresh();
  system.addEventListener('change', refresh);
  document.addEventListener('DOMContentLoaded', () => {
    refresh();
    document.querySelector('#theme-toggle').addEventListener('click', () => {
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch {}
      refresh();
    });
  });
})();