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

  const wholeKroner = /^(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2})$/;
  // Scenarios reference the same lines as the base budget. Never add a
  // second price for an item already included or paid for in another offer.
  function setupScenario(budget, rows, byId) {
    const panel = budget.querySelector('#usikkerhed');
    const result = panel.querySelector('.risk-result');
    const add = panel.querySelector('.add-risk select');
    const jump = budget.querySelector('.show-risk');
    const cases = new Map();
    const removed = panel.querySelector('.removed-risks');
    const removedList = removed.querySelector('div');
    const removedTitle = removed.querySelector('summary');
    const activeList = panel.querySelector('.risk-list');
    const sewerRate = 675; // Bolius / Molio Priskalk 2025, se VAND-03.
    const prompts = {
      'VAND-05': 'Vi anlægger nye faskiner',
      'VAND-09': 'Vi graver gamle faskiner op',
      'VAND-03': 'En ledning skal flyttes',
      'JORD-02': 'Jorden skal udskiftes eller drænes',
      'PL-03': 'Der er gamle fundamenter i jorden',
      'TAG-05': 'Husets udhæng skal tilpasses',
      'SAG-10': 'Der kræves ekstra rådgivning om dispensation'
    };

    function append(row, checked) {
      const box = panel.querySelector('template').content.firstElementChild.cloneNode(true);
      const pick = box.querySelector('.risk-pick input');
      const source = box.querySelector('select');
      const fields = box.querySelector('.risk-fields');
      const [low, high] = fields.querySelectorAll('.risk-range input');
      const length = fields.querySelector('.risk-length input');
      const quantity = fields.querySelector('.risk-pricing input');
      const soakaway = row.id === 'VAND-05' || row.id === 'VAND-09';
      const error = box.querySelector('.risk-error');
      const label = prompts[row.id] || row.name;
      const visibility = box.querySelector('.risk-visible input');
      visibility.setAttribute('aria-label', 'Vis i scenariet · ' + label);
      visibility.onchange = () => {
        pick.checked = false;
        const visible = visibility.checked;
        const destination = visible ? activeList : removedList;
        destination.append(box);
        const hidden = removedList.childElementCount;
        removed.hidden = !hidden;
        if (!visible || !hidden) removed.open = false;
        removedTitle.textContent = 'Fjernede poster (' + hidden + ') · Vis igen';
        calculate();
        if (visible) visibility.focus();
        else removedTitle.focus();
      };
      box.dataset.risk = row.id;
      box.querySelector('.risk-pick span').textContent = label;
      fields.querySelector('p').textContent = row.id + ' · ' + row.element.querySelector('p').textContent;
      if (!prompts[row.id]) {
        const advice = row.element.querySelector('.cost-advice').cloneNode(true);
        advice.removeAttribute('id');
        fields.prepend(advice);
      }
      source.setAttribute('aria-label', label + ' · scenariepris');
      if (soakaway) {
        quantity.parentElement.hidden = false;
        quantity.previousElementSibling.textContent = row.id === 'VAND-05' ? 'Antal nye' : 'Antal fjernede';
        source.add(new Option('Samlet pris', 'manual'));
        source.add(new Option('Pris pr. faskine', 'unit'));
        if (row.id === 'VAND-05') {
          fields.querySelector('p').textContent = 'Tæl selvstændige anlæg. Flere kassetter kan udgøre én faskine. Ved ét anlæg kan du vælge Karls Kloakservices eksempel for ca. 50 m² tag.';
        } else {
          source.add(new Option('Med i samlet pris for nye', 'included'));
        }
      }
      for (const o of row.choice.options) {
        if (o.dataset.high) source.append(o.cloneNode(true));
      }
      if (row.id === 'VAND-03') source.add(new Option('Kun kloakrør · ' + sewerRate + ' kr./m', 'metres'));
      source.hidden = !source.options.length;
      if (!soakaway) source.add(new Option('Eget skøn', 'manual'));
      source.selectedIndex = 0;
      error.id = 'scenario-error-' + row.id;
      for (const input of [low, high, length, quantity]) input.setAttribute('aria-describedby', error.id);
      pick.checked = checked;
      cases.set(row, {box, pick, source, fields, low, high, length, error, soakaway, quantity,
        basis: source.value, prices: new Map()});
      activeList.append(box);
      if (checked) pick.focus();
    }

    function reset() {
      cases.clear();
      activeList.replaceChildren();
      removedList.replaceChildren();
      removed.hidden = true;
      removed.open = false;
      for (const id of Object.keys(prompts)) append(byId.get(id), false);
    }

    function calculate() {
      const priced = rows.filter(r => r.priced);
      const eligible = r => r.status === 'open' && r.mode !== 'covered' && !r.invalid && r.id !== 'SLUT-05';
      const available = rows.filter(r => eligible(r) && !cases.has(r));
      add.replaceChildren(new Option(available.length ? 'Vælg en post' : 'Ingen flere åbne poster', ''),
        ...available.map(r => new Option(r.id + ' · ' + r.name, r.id)));
      add.disabled = !available.length;
      let selected = 0;
      const amounts = [];
      const problems = [];
      for (const [row, c] of cases) {
        const {box, pick, source, fields, low, high, length, error, soakaway, quantity} = c;
        if (box.parentElement === removedList) {
          fields.hidden = true;
          pick.disabled = true;
          pick.checked = false;
          continue;
        }
        pick.disabled = !eligible(row);
        if (pick.disabled) pick.checked = false;
        fields.hidden = !pick.checked;
        const qty = quantity.value.trim();
        const validQty = /^[1-9]\d{0,2}$/.test(qty);
        if (soakaway) {
          // A guide price for one roof cannot be multiplied by the number of systems.
          for (const option of source.querySelectorAll('option[data-high]')) {
            option.disabled = option.hidden = qty !== '1';
            if (option.disabled && option.selected) source.value = 'manual';
          }
          if (row.id === 'VAND-09') {
            const install = cases.get(byId.get('VAND-05'));
            const included = source.querySelector('[value=included]');
            included.disabled = included.hidden = !install.pick.checked || install.source.value !== 'manual';
            if (included.disabled && included.selected) source.value = 'manual';
          }
          // Keep unit and total prices separate when switching between them.
          if (c.basis !== source.value) {
            c.prices.set(c.basis, [low.value, high.value]);
            c.basis = source.value;
            [low.value, high.value] = c.prices.get(c.basis) || ['', ''];
          }
        }
        const unit = source.value === 'unit';
        const manual = source.value === 'manual' || unit;
        const metres = source.value === 'metres';
        box.querySelector('.risk-length').hidden = !metres;
        error.hidden = true;
        error.textContent = '';
        for (const input of [quantity, length, low, high]) input.removeAttribute('aria-invalid');
        box.querySelector('.risk-range').hidden = !manual;
        const note = box.querySelector('.risk-note');
        if (pick.disabled) {
          note.textContent = row.status === 'out' ? 'Fravalgt i budgettet'
            : row.status === 'covered' ? 'Dækket af et tilbud'
            : row.priced ? 'Allerede i budgettet' : 'Afklar i budgettet';
          continue;
        }
        note.textContent = soakaway ? 'Antal og pris åbne'
          : manual ? 'Eget skøn' : metres ? 'Kun kloakrør · ' + sewerRate + ' kr./m'
          : money(+source.value, +source.selectedOptions[0].dataset.high);
        if (!pick.checked) continue;
        selected++;
        function explain(input, message) {
          error.hidden = false;
          error.textContent = message;
          input.setAttribute('aria-invalid', 'true');
          problems.push({row, input, message});
        }
        if (soakaway) {
          const [lower, upper] = fields.querySelectorAll('.risk-range span');
          lower.textContent = unit ? 'Lav pris pr. stk. i kr.' : 'Lav samlet pris i kr.';
          upper.textContent = unit ? 'Høj pris pr. stk. i kr.' : 'Høj samlet pris i kr.';
          if (!validQty) {
            explain(quantity, row.id === 'VAND-05' ? 'Skriv hvor mange nye faskiner du vil regne på (helt tal fra 1).'
              : 'Skriv hvor mange gamle faskiner du vil fjerne (helt tal fra 1).');
            continue;
          }
          if (source.value === 'included') {
            note.textContent = 'Med i prisen for nye';
            amounts.push({low: 0, high: 0});
            continue;
          }
        }
        if (metres) {
          const value = length.value.trim();
          const valid = /^\d{1,3}(?:[.,]\d{1,2})?$/.test(value) && Number(value.replace(',', '.')) > 0;
          if (valid) {
            const price = Math.round(Number(value.replace(',', '.')) * sewerRate);
            amounts.push({low: price, high: price});
            note.textContent = money(price, price) + ' · kun rør';
          } else {
            note.textContent = 'Længde mangler';
            explain(length, 'Skriv rørets længde i meter, fx 2,5. Længden skal være over 0.');
          }
          continue;
        }
        if (!manual) {
          if (soakaway) note.textContent = money(+source.value, +source.selectedOptions[0].dataset.high);
          amounts.push({low: +source.value, high: +source.selectedOptions[0].dataset.high});
          continue;
        }
        const a = low.value.trim(), b = high.value.trim();
        const lo = Number(a.replaceAll('.', '')), hi = b ? Number(b.replaceAll('.', '')) : lo;
        const badLow = !wholeKroner.test(a);
        const badHigh = !!b && (!wholeKroner.test(b) || (!badLow && hi < lo));
        if (badLow || badHigh) {
          note.textContent = a ? 'Ret prisen' : 'Pris mangler';
          explain(badLow ? low : high, !a ? (unit ? 'Skriv prisen pr. faskine i hele kroner.'
            : 'Skriv prisen i det første beløbsfelt. Ét beløb er nok.')
            : badLow || !wholeKroner.test(b) ? 'Skriv beløbet i hele kroner uden øre.'
            : 'Det høje beløb er lavere end det lave. Ret det eller lad feltet stå tomt.');
        } else {
          const factor = unit ? Number(qty) : 1;
          note.textContent = money(lo * factor, hi * factor);
          amounts.push({low: lo * factor, high: hi * factor});
        }
      }

      result.replaceChildren();
      const show = (name, value) => {
        const line = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = value;
        line.append(name, strong);
        result.append(line);
      };
      const missing = problems.length;
      result.classList.toggle('needs-input', !!missing);
      jump.textContent = 'Kendte usikkerheder · ' + (!selected ? 'Prøv et scenarie' :
        missing ? 'Udfyld ' + count(missing) : sum(amounts));
      if (!selected) {
        result.textContent = activeList.childElementCount ? 'Vælg en hændelse ovenfor for at se forskellen.'
          : 'Listen er tom. Vis en fjernet post igen eller tilføj en anden byggepost.';
        return;
      }
      if (missing) {
        result.append('Vælg en post for at gå til feltet, eller fjern fluebenet for at udelade posten.');
        for (const {row, input, message} of problems) {
          const button = document.createElement('button');
          button.type = 'button';
          const title = document.createElement('strong');
          title.textContent = row.id + ' · ' + row.name;
          button.append(title, message);
          button.onclick = () => {
            input.focus({preventScroll: true});
            input.scrollIntoView({block: 'center'});
          };
          result.append(button);
        }
        if (amounts.some(item => item.high)) show('Kun de udfyldte poster', sum(amounts));
        return;
      }
      show('Mulig merudgift', sum(amounts));
      const reserve = byId.get('SLUT-05');
      if (rows.some(r => r.invalid) || reserve.mode === 'covered') {
        show('Beregning afventer', reserve.mode === 'covered' ? 'Afklar reserven i tilbuddet' : 'Ret beløb i budgettet');
        return;
      }
      const funded = reserve.priced ? reserve.low : 0;
      const extra = key => Math.max(0, amounts.reduce((s, item) => s + item[key], 0) - funded);
      if (priced.length) show('Grundbudget · kendte beløb', sum(priced));
      show('Reserve i grundbudgettet', reserve.priced ? money(funded, funded) : 'Ingen indregnet');
      if (funded) show('Ud over reserven', money(extra('low'), extra('high')));
      show('Delsum i scenariet', sum([...priced, {low: extra('low'), high: extra('high')}]));
      const other = rows.filter(r => r.status === 'open').length - selected;
      if (other) show('Andre poster uden beløb', count(other));
      const pipe = cases.get(byId.get('VAND-03'));
      if (pipe.pick.checked && pipe.source.value === 'metres') {
        show('Ledningsomlægning', 'Kun nyt kloakrør medregnet');
      }
    }

    add.onchange = () => {
      if (add.value) append(byId.get(add.value), true);
    };
    jump.onclick = () => {
      panel.open = true;
      panel.querySelector('summary').focus();
      panel.scrollIntoView();
    };
    panel.querySelector('.reset-risk').onclick = () => { reset(); calculate(); };
    reset();
    jump.hidden = panel.hidden = false;
    return {calculate, reset};
  }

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

    const scenario = annual ? null : setupScenario(budget, rows, byId);

    function read(row) {
      const mode = row.choice.value;
      row.mode = mode;
      row.input.hidden = mode !== 'manual';
      row.target.hidden = mode !== 'covered';
      const text = row.input.value.trim();
      row.invalid = mode === 'manual' && text !== '' && !wholeKroner.test(text);
      row.input.setAttribute('aria-invalid', String(row.invalid));
      row.element.querySelector('.line-error').hidden = !row.invalid;
      row.priced = mode === 'manual' ? !!text && !row.invalid : mode === 'self' || !!row.choice.selectedOptions[0].dataset.high;
      row.low = row.high = null;
      if (row.priced) {
        row.low = mode === 'manual' ? Number(text.replaceAll('.', '')) : mode === 'self' ? 0 : Number(mode);
        row.high = mode === 'manual' || mode === 'self' ? row.low : Number(row.choice.selectedOptions[0].dataset.high);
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
      const examples = priced.filter(r => r.mode !== 'manual' && r.mode !== 'self').length;
      const text = [count(priced.length) + ' med beløb', examples + (examples === 1 ? ' priseksempel' : ' priseksempler')];
      if (covered) text.push(covered + ' dækket andetsteds');
      if (out) text.push(out + ' fravalgt');
      get('.cost-headline').textContent = invalid ? 'Ret beløb' : missing ? count(missing) + ' uden pris'
        : priced.length ? (annual ? 'Drift pr. år' : 'Byggeoverslag') : 'Ingen poster valgt';
      get('.cost-status').textContent = text.join(' · ');
      get('.cost-partial').hidden = invalid || !priced.length;
      get('.cost-label').textContent = (missing ? 'Kun delsum' : 'Vejledende sum') + (annual ? ' pr. år' : '');
      scenario?.calculate();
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
      scenario?.reset();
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
  for (const link of document.querySelectorAll('[data-budget-line]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const row = block.querySelector('[data-line="' + link.dataset.budgetLine + '"]');
      if (!row) return;
      event.preventDefault();
      const budget = row.closest('.cost-grid');
      show(buttons[budgets.indexOf(budget)]);
      const search = budget.querySelector('input[type=search]');
      search.value = row.dataset.line;
      search.dispatchEvent(new Event('input', {bubbles:true}));
      budget.querySelector('.cost-search').scrollIntoView({block:'center'});
      search.focus({preventScroll:true});
    });
  }
  function visitScenario() {
    if (location.hash !== '#usikkerhed') return;
    show(buttons[0]);
    const panel = document.getElementById('usikkerhed');
    panel.open = true;
    panel.scrollIntoView();
  }
  window.addEventListener('hashchange', visitScenario);
  visitScenario();
})();
