/* Ephemeral estimates. No storage, URL parameters or network requests. */
(() => {
  const block = document.getElementById('oekonomi');
  const budgets = [...block.querySelectorAll('.cost-grid')];
  const switches = block.querySelector('.budget-switch');
  const format = new Intl.NumberFormat('da-DK');
  const money = (low, high) => (low === high ? format.format(low)
    : format.format(low) + '–' + format.format(high)) + ' kr.';
  const sum = rows => money(...['low', 'high'].map(key => rows.reduce((v, r) => v + r[key], 0)));
  const count = n => n + (n === 1 ? ' post' : ' poster');

  function setup(budget) {
    const get = selector => budget.querySelector(selector);
    const annual = budget.id === 'budget-annual';
    const groups = [...budget.querySelectorAll('.cost-group')];
    const search = get('.cost-search input');
    const rows = [...budget.querySelectorAll('.cost-row')].map(element => ({
      element, id: element.dataset.line, name: element.querySelector('b').textContent,
      group: element.closest('.cost-group'), choice: element.querySelector('select'),
      input: element.querySelector('input'), target: element.querySelector('.covered-by'),
      terms: element.textContent.toLocaleLowerCase('da-DK')
    }));
    const byId = new Map(rows.map(row => [row.id, row]));

    function read(row) {
      const mode = row.choice.value;
      row.mode = mode;
      row.input.hidden = mode !== 'manual';
      row.target.hidden = mode !== 'covered';
      const text = row.input.value.trim();
      row.invalid = mode === 'manual' && text !== '' && !/^(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2})$/.test(text);
      row.input.setAttribute('aria-invalid', String(row.invalid));
      row.element.querySelector('.line-error').hidden = !row.invalid;
      row.priced = mode === 'manual' ? !!text && !row.invalid : !!row.choice.selectedOptions[0].dataset.high;
      row.low = row.high = null;
      if (row.priced) {
        row.low = mode === 'manual' ? Number(text.replaceAll('.', '')) : Number(mode);
        row.high = mode === 'manual' ? row.low : Number(row.choice.selectedOptions[0].dataset.high);
      }
      row.status = row.priced ? 'priced' : mode === 'out' ? 'out' : 'open';
    }

    function update() {
      rows.forEach(read);
      const priced = rows.filter(r => r.priced);
      const offers = priced.filter(r => r.mode === 'manual' && r.low > 0);
      // A reference can only go directly to a positive amount in this budget.
      // No chains, circular references or links from annual to construction.
      for (const row of rows.filter(r => r.mode === 'covered')) {
        const previous = row.target.value;
        const options = offers.map(r => new Option(r.id + ' · ' + r.name, r.id));
        row.target.replaceChildren(new Option(options.length ? 'Vælg en post med eget beløb'
          : 'Indtast et beløb på en anden post først', ''), ...options);
        if (offers.includes(byId.get(previous))) {
          row.target.value = previous;
          row.status = 'covered';
        }
      }
      for (const row of rows) row.element.dataset.state = row.invalid ? 'invalid' : row.status;
      for (const group of groups) {
        const lines = rows.filter(r => r.group === group);
        const amounts = lines.filter(r => r.priced);
        const missing = lines.filter(r => r.status === 'open').length;
        const invalid = lines.some(r => r.invalid);
        const caption = group.querySelector('.cost-count');
        caption.textContent = invalid ? 'Ret beløb' : missing ? missing + (missing === 1 ? ' åben' : ' åbne')
          : amounts.length ? sum(amounts) : 'Ingen særpris';
        group.classList.toggle('ready', !missing);
        const value = group.querySelector('.group-value');
        value.hidden = !missing || !amounts.length || invalid;
        value.textContent = 'Delsum for ' + count(amounts.length) + ' · ' + sum(amounts);
      }
      const missing = rows.filter(r => r.status === 'open').length;
      const invalid = rows.some(r => r.invalid);
      const covered = rows.filter(r => r.status === 'covered').length;
      const out = rows.filter(r => r.status === 'out').length;
      const text = [count(priced.length) + ' med beløb'];
      if (covered) text.push(covered + ' dækket andetsteds');
      if (out) text.push(out + ' fravalgt');
      get('.cost-headline').textContent = invalid ? 'Ret beløb' : missing ? count(missing) + ' uden pris'
        : priced.length ? (annual ? 'Drift pr. år' : 'Byggeoverslag') : 'Ingen poster valgt';
      get('.cost-status').textContent = text.join(' · ');
      get('.cost-partial').hidden = invalid || !priced.length;
      get('.cost-label').textContent = (missing ? 'Kun delsum' : 'Vejledende sum') + (annual ? ' pr. år' : '');
      get('.cost-value').textContent = !invalid && priced.length ? sum(priced) : '';
    }

    let beforeSearch;
    function filter() {
      const term = search.value.trim().toLocaleLowerCase('da-DK');
      if (term && !beforeSearch) beforeSearch = groups.filter(g => g.open);
      for (const group of groups) {
        const match = group.querySelector('.cost-name').textContent.toLocaleLowerCase('da-DK').includes(term);
        const lines = rows.filter(r => r.group === group);
        for (const row of lines) row.element.hidden = !match && !row.terms.includes(term);
        group.hidden = lines.every(r => r.element.hidden);
        if (term) group.open = !group.hidden;
        else if (beforeSearch) group.open = beforeSearch.includes(group);
      }
      if (!term) beforeSearch = null;
      get('.cost-empty').hidden = groups.some(g => !g.hidden);
      get('.cost-search button').disabled = !search.value;
      budget.classList.toggle('searching', !!term);
    }

    budget.addEventListener('input', event => {
      if (event.target === search) filter();
      else if (event.target.tagName === 'INPUT') update();
    });
    budget.addEventListener('change', event => {
      if (event.target.tagName !== 'SELECT') return;
      if (annual && event.target === byId.get('ENERGI-01').choice) {
        const service = byId.get('DRIFT-01').choice;
        if (event.target.value !== '2299' && service.value === '995') service.value = 'open';
      }
      update();
    });
    get('.cost-search button').onclick = () => {
      search.value = '';
      filter();
      search.focus();
    };
    get('.clear-costs').onclick = () => {
      for (const {choice, input, target} of rows) {
        choice.selectedIndex = [...choice.options].findIndex(o => o.defaultSelected);
        input.value = '';
        target.replaceChildren();
      }
      search.value = '';
      filter();
      update();
    };
    budget.querySelectorAll('.cost-edit,.cost-search,.clear-costs').forEach(e => e.hidden = false);
    filter();
    update();
  }

  for (const budget of budgets) setup(budget);
  const buttons = [...switches.querySelectorAll('button')];
  function show(button) {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
    for (const budget of budgets) budget.hidden = budget.id !== button.getAttribute('aria-controls');
  }
  for (const button of buttons) button.onclick = () => show(button);
  switches.hidden = false;
  show(buttons[0]);
})();
