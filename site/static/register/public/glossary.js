/* Local search only: no user text or project data leaves the page. */
(() => {
  const root = document.querySelector('#ordforklaringer');
  if (!root) return;
  const form = root.querySelector('form');
  const input = form.querySelector('input');
  const status = form.querySelector('[role="status"]');
  const terms = [...root.querySelectorAll('.glossary-term')];
  const groups = [...root.querySelectorAll('.glossary-group')];
  const normalize = value => value.toLocaleLowerCase('da').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function filter() {
    const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const term of terms) {
      term.hidden = !words.every(word => normalize(term.textContent).includes(word));
      if (!term.hidden) count++;
    }
    for (const group of groups) group.hidden = ![...group.querySelectorAll('.glossary-term')].some(term => !term.hidden);
    status.textContent = `${count} af ${terms.length} ordforklaringer`;
    root.querySelector('.glossary-empty').hidden = count !== 0;
  }
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !root.contains(target)) return;
    input.value = '';
    filter();
    if (target.matches('.glossary-term')) target.open = true;
    target.scrollIntoView({block: 'start'});
  }
  form.hidden = false;
  form.addEventListener('submit', event => event.preventDefault());
  input.addEventListener('input', filter);
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    filter();
    input.focus();
  });
  window.addEventListener('hashchange', reveal);
  document.querySelectorAll('a[href^="#ord"]').forEach(link => link.addEventListener('click', () => {
    if (link.hash === location.hash) reveal();
  }));
  filter();
  reveal();
})();
