/* Local examples. Do not send, store or add these values to the URL. */
(() => {
  const block = document.getElementById('oekonomi');
  const get = selector => block.querySelector(selector);
  const fields = [...block.querySelectorAll('input')];
  const choices = [...block.querySelectorAll('select')];
  const money = n => new Intl.NumberFormat('da-DK').format(n) + ' kr.';
  const reset = get('#clear-costs');
  function update() {
    let value = 4590 + choices.reduce((n, c) => n + Number(c.value), 0);
    let unknown = 0, invalid = false;
    for (const field of fields) {
      const raw = field.value.trim();
      const ok = /^(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2})$/.test(raw);
      const bad = raw !== '' && !ok;
      field.setAttribute('aria-invalid', String(bad));
      if (bad) invalid = true;
      if (ok) value += Number(raw.replaceAll('.', ''));
      else unknown++;
    }
    get('#cost-error').hidden = !invalid;
    get('#estimate-label').textContent = invalid ? 'Kontrollér beløbene'
      : !unknown ? 'Dit samlede byggeoverslag' : unknown === fields.length ? 'Delsum for 3 priseksempler' : 'Delsum med dine tal';
    get('#estimate-value').textContent = invalid ? '—' : money(value);
    const msg = invalid ? 'Ret de markerede felter før beregning.' : unknown
      ? 'Samlet pris afventer ' + unknown + (unknown === 1 ? ' post.' : ' poster.')
      : 'Alle poster er udfyldt. Beløbet er vejledende.';
    get('#estimate-status').textContent = msg;
  }
  get('.cost-inputs').hidden = reset.hidden = false;
  block.addEventListener('input', update);
  reset.onclick = () => {
    fields.forEach(input => input.value = '');
    choices.forEach(select => select.selectedIndex = 0);
    update();
  };
  update();
})();
