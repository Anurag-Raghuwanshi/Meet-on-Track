/*
 * Meet on Track — type-to-search for long dropdowns.
 *
 * With thousands of trains and stations a plain <select> is hard to use, so any
 * select with many options gets a search box in front of it. The select stays in
 * the page (hidden) and keeps the chosen value, so the rest of the code can keep
 * reading and setting select.value as before.
 */
(function () {
  const LIMIT = 60;
  const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  let seq = 0;

  function labelOf(select) {
    const opt = select.selectedOptions && select.selectedOptions[0];
    return opt && opt.value ? opt.textContent : '';
  }

  function upgrade(select) {
    if (select.dataset.search === 'on') return;
    select.dataset.search = 'on';
    seq += 1;

    const input = document.createElement('input');
    input.type = 'search';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.className = `${select.className} search-select`.trim();
    input.setAttribute('aria-label', select.getAttribute('aria-label') || 'Search');
    input.placeholder = select.dataset.placeholder || (document.documentElement.lang === 'hi' ? 'नाम या नंबर लिखें' : 'Type a name or number');
    if (select.required) input.required = true;
    select.required = false;

    const list = document.createElement('datalist');
    list.id = `searchList${seq}`;
    input.setAttribute('list', list.id);

    select.style.display = 'none';
    select.insertAdjacentElement('afterend', input);
    input.insertAdjacentElement('afterend', list);

    function fill() {
      list.innerHTML = '';
      const frag = document.createDocumentFragment();
      for (const o of select.options) {
        if (!o.value) continue;
        const d = document.createElement('option');
        d.value = o.textContent;
        frag.appendChild(d);
      }
      list.appendChild(frag);
    }

    function sync() {
      if (document.activeElement !== input) input.value = labelOf(select);
    }

    // Keep the search box in step when code sets select.value.
    Object.defineProperty(select, 'value', {
      configurable: true,
      get() { return valueDesc.get.call(this); },
      set(v) { valueDesc.set.call(this, v); input.value = labelOf(this); },
    });

    function choose(text) {
      const q = text.trim().toLowerCase();
      if (!q) return false;
      const opts = [...select.options].filter((o) => o.value);
      const hit =
        opts.find((o) => o.textContent.toLowerCase() === q) ||
        opts.find((o) => o.value.toLowerCase() === q) ||
        opts.find((o) => o.textContent.toLowerCase().startsWith(`${q} `)) ||
        (() => { const m = opts.filter((o) => o.textContent.toLowerCase().includes(q)); return m.length === 1 ? m[0] : null; })();
      if (!hit) return false;
      if (valueDesc.get.call(select) !== hit.value) {
        valueDesc.set.call(select, hit.value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      input.value = hit.textContent;
      input.setCustomValidity('');
      return true;
    }

    input.addEventListener('input', () => {
      // A suggestion picked from the list arrives as the full label.
      const exact = [...select.options].some((o) => o.value && o.textContent === input.value);
      if (exact) choose(input.value);
    });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('change', () => {
      if (!choose(input.value)) {
        input.setCustomValidity(document.documentElement.lang === 'hi' ? 'सूची में से चुनें' : 'Pick one from the list');
      }
    });
    input.addEventListener('blur', () => {
      if (!choose(input.value)) { input.value = labelOf(select); input.setCustomValidity(''); }
    });

    new MutationObserver(() => { fill(); sync(); }).observe(select, { childList: true });
    fill();
    sync();
  }

  function watch(select) {
    if (select.dataset.searchWatch) return;
    select.dataset.searchWatch = '1';
    const check = () => { if (select.options.length > LIMIT) upgrade(select); };
    new MutationObserver(check).observe(select, { childList: true });
    check();
  }

  function scan(root) {
    root.querySelectorAll('select').forEach(watch);
  }

  scan(document);
  new MutationObserver((muts) => {
    for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) (n.matches('select') ? watch(n) : scan(n)); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
