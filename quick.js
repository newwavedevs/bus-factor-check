/* The quick check, no file needed (29 Dec 2026): the visitor picks roles, the grid fills in what each role usually knows, they correct it.
   Everything stays in the page: names are written with textContent and are never stored or sent. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('quick')) return;
  const MAX_PEOPLE = 12, MAX_PARTS = 12;
  /* role: [name in a sentence, the parts it usually knows]. A starting guess. */
  const ROLES = {
    Backend: ['backend engineer', ['Payments', 'Sign-in', 'Reports']],
    Frontend: ['frontend engineer', ['Main screens']],
    'Full-stack': ['full-stack engineer', ['Sign-in', 'Main screens', 'Reports']],
    Mobile: ['mobile engineer', ['Mobile app']],
    DevOps: ['DevOps engineer', ['Releases']],
    CTO: ['CTO', ['Sign-in', 'Releases']]
  };
  const KEYS = Object.keys(ROLES), NTH = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ');
  /* person: {id, role, no, name (null = the role's own label)}; part: {base (the name the roles refer to), name, by: ids of the people who can fix it} */
  let people = [], parts = ['Payments', 'Sign-in', 'Main screens', 'Mobile app', 'Releases', 'Reports'].map(x => ({ base: x, name: x, by: [] })), gone = new Set(), next = 1, wait = 0;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (cls, text, label, act) => { const b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', () => { act(); }); return b; };
  const inRole = k => people.filter(p => p.role === k);
  const column = p => p.name || p.role + (p.no > 1 ? ' ' + p.no : '');
  const inText = p => p.name || 'the ' + (inRole(p.role).length > 1 ? NTH[p.no - 1] + ' ' : '') + ROLES[p.role][0];
  const partName = a => a.name.trim() || 'Unnamed part';
  const left = a => people.filter(p => a.by.includes(p.id) && !gone.has(p.id));
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const listParts = a => and(a.length > 3 ? a.slice(0, 2).concat(a.length - 2 + ' more parts') : a);

  function add(role) {
    if (people.length >= MAX_PEOPLE) return;
    const p = { id: next++, role: role, no: inRole(role).length + 1, name: null };
    people.push(p); people.sort((a, b) => KEYS.indexOf(a.role) - KEYS.indexOf(b.role) || a.no - b.no);
    parts.forEach(a => { if (ROLES[role][1].includes(a.base)) a.by.push(p.id); });
  }
  function drop(p) {
    people = people.filter(x => x !== p); gone.delete(p.id);
    parts.forEach(a => { a.by = a.by.filter(id => id !== p.id); });
    inRole(p.role).forEach((x, i) => { x.no = i + 1; });
  }

  /* The smallest group whose leaving gives more than half of the parts nobody. At most 12 people, so every group is tried. */
  function busFactor() {
    const here = people.filter(p => !gone.has(p.id)), masks = parts.map(a => here.reduce((m, p, i) => a.by.includes(p.id) ? m | 1 << i : m, 0));
    let best = here.length;
    for (let g = 0; g < 1 << here.length; g++) {
      let size = 0; for (let x = g; x; x &= x - 1) size++;
      if (size < best && masks.filter(m => !(m & ~g)).length * 2 > parts.length) best = size;
    }
    return best;
  }

  const box = $('q-head').closest('.bf-qres');
  function result() {
    clearTimeout(wait);
    const n = parts.length, marked = parts.some(a => a.by.length), bus = busFactor();
    const nobody = parts.filter(a => !left(a).length).length, lost = parts.filter(a => a.by.length && !left(a).length).map(partName), solo = parts.filter(a => left(a).length === 1);
    let head, text;
    if (!people.length) { head = 'Who is on your team?'; text = 'Add at least one person above.'; }
    else if (!marked) { head = 'Mark who knows what.'; text = 'Tap a square for each part a person could fix alone. The result appears here.'; }
    else if (gone.size) {
      const w = gone.size > 3 ? 'these ' + gone.size + ' people' : and(people.filter(p => gone.has(p.id)).map(inText));
      head = 'Without ' + w + (lost.length ? ', nobody can fix ' + listParts(lost) + '.' : nobody ? ', no other part is left without someone.' : ', every part still has someone.');
      text = lost.length * 2 > n ? 'That is more than half of the product.' : nobody * 2 > n ? (lost.length ? 'With the parts nobody could fix before, that is more than half of the product.' : 'More than half of the product already had nobody who could fix it.')
        : solo.length ? listParts(solo.map(partName)) + (solo.length === 1 ? ' would depend on one person.' : ' would each depend on one person.')
        : (nobody ? 'The other parts still have' : 'Every part would still have') + ' two people or more.';
    } else {
      head = !bus ? nobody + ' of ' + n + (nobody === 1 ? ' parts has' : ' parts have') + ' nobody marked.' : bus === 1 ? 'One resignation would put this product in trouble.' : bus === 2 ? 'Two people hold this product together.' : 'It would take ' + bus + ' people leaving to lose most of this product.';
      if (!bus) text = 'If that is right, more than half of your product has nobody who can fix it. If you are still marking, carry on.';
      else if (solo.length) {
        const by = new Map(); solo.forEach(a => { const p = left(a)[0]; by.set(p, (by.get(p) || []).concat(partName(a))); });
        const top = Array.from(by).sort((a, b) => b[1].length - a[1].length)[0], w = inText(top[0]);
        text = solo.length + ' of ' + n + (solo.length === 1 ? ' parts has only one person who can fix it' : ' parts have only one person who can fix them') + '. Start with ' + w + ': only they can fix ' + listParts(top[1]) + '.' + (people.length > 1 ? ' Let someone else make the next small change there, with ' + w + ' reviewing it.' : '');
      } else text = nobody ? nobody + ' of ' + n + (nobody === 1 ? ' parts has' : ' parts have') + ' nobody.' : 'Every part has at least two people. Check again when somebody joins or leaves.';
    }
    /* written only when changed, so a screen reader hears each result once */
    [['q-bus', marked ? String(bus) : '–'], ['q-head', head], ['q-text', text]].forEach(x => { if ($(x[0]).textContent !== x[1]) $(x[0]).textContent = x[1]; });
    /* the box never shrinks, so the grid below does not move under the finger between two taps */
    box.style.minHeight = Math.max(parseFloat(box.style.minHeight) || 0, box.offsetHeight) + 'px';
  }

  function team() {
    $('q-team').replaceChildren(...KEYS.map((k, i) => {
      const n = inRole(k).length, box = el('div', 'bf-qrole' + (n ? '' : ' bf-qoff')), name = el('span', '', k + ' ');
      if (n) name.append(el('b', '', n));
      const less = button('', '−', 'Remove one ' + ROLES[k][0], () => { drop(inRole(k).pop()); all(); }), more = button('', '+', 'Add one ' + ROLES[k][0], () => { add(k); all(); });
      less.dataset.k = 'less' + i; more.dataset.k = 'more' + i; less.disabled = !n; more.disabled = people.length >= MAX_PEOPLE;
      box.append(less, name, more); return box;
    }));
    $('q-cap').hidden = people.length < MAX_PEOPLE;
  }
  function grid() {
    const t = $('q-grid'), top = el('tr'); top.append(el('td', 'bf-qpart'));
    people.forEach(p => {
      const th = el('th'), out = gone.has(p.id), b = button('bf-qwho', column(p), column(p) + ' leaves', () => { if (out) gone.delete(p.id); else gone.add(p.id); all(); });
      th.scope = 'col'; th.setAttribute('aria-label', column(p)); b.dataset.k = 'who' + p.id; b.setAttribute('aria-pressed', out); th.append(b); top.append(th);
    });
    t.style.setProperty('--n', people.length);
    t.tHead.replaceChildren(top);
    t.tBodies[0].replaceChildren(...parts.map((a, i) => {
      const tr = el('tr'), l = left(a), th = el('th', 'bf-qpart' + (l.length ? l.length === 1 ? ' bf-qone' : '' : ' bf-qnone')); th.scope = 'row';
      th.append(el('b', '', partName(a)), el('span', '', l.length ? l.length === 1 ? 'only ' + column(l[0]) : l.length + ' people' : 'nobody')); tr.append(th);
      people.forEach(p => {
        const on = a.by.includes(p.id), td = el('td'), b = button('bf-qcell' + (gone.has(p.id) ? ' bf-qgone' : l.length === 1 && l[0] === p ? ' bf-qsolo' : ''), null, column(p) + ' can fix ' + partName(a), () => { a.by = on ? a.by.filter(x => x !== p.id) : a.by.concat(p.id); all(); });
        b.dataset.k = 'cell' + i + '-' + p.id; b.setAttribute('aria-pressed', on); b.append(el('i')); td.append(b); tr.append(td);
      });
      return tr;
    }));
    $('q-back').hidden = !gone.size;
  }
  function form() {
    const row = (value, label, set, remove, last) => {
      const box = el('div', 'bf-qfield'), input = el('input'); input.value = value; input.maxLength = 28; input.autocomplete = 'off'; input.setAttribute('aria-label', label);
      const b = button('', '×', 'Remove ' + value, remove); b.disabled = last;
      input.addEventListener('input', () => { set(input.value); grid(); b.setAttribute('aria-label', 'Remove ' + (input.value.trim() || 'this line')); clearTimeout(wait); wait = setTimeout(result, 500); });
      box.append(input, b); return box;
    };
    /* the next line's button, not its field: a field would open the keyboard on a phone */
    const after = (list, i) => { const f = list.querySelectorAll('button:enabled'); (f.length ? f[Math.min(i, f.length - 1)] : $('q-names')).focus({ preventScroll: true }); };
    $('q-people').replaceChildren(...people.map((p, i) => row(column(p), 'Name of person ' + (i + 1), v => { p.name = v.trim() || null; }, () => { drop(p); all(); after($('q-people'), i); }, false)));
    $('q-parts').replaceChildren(...parts.map((a, i) => row(a.name, 'Name of part ' + (i + 1), v => { a.name = v; }, () => { parts = parts.filter(x => x !== a); all(); after($('q-parts'), i); }, parts.length < 3)));
    $('q-add').disabled = parts.length >= MAX_PARTS;
  }
  function all() {
    const f = document.activeElement, k = f && f.dataset && $('quick').contains(f) ? f.dataset.k : null;
    team(); grid(); result(); form();
    if (k) { let e = $('quick').querySelector('[data-k="' + k + '"]'); if (e && e.disabled) e = e.parentNode.querySelector('button:enabled'); if (e) e.focus({ preventScroll: true }); }
  }

  $('q-back').addEventListener('click', () => { gone.clear(); all(); $('q-names').focus({ preventScroll: true }); });
  window.addEventListener('resize', () => { box.style.minHeight = ''; });
  /* keyboard: keep the focused square out from under the sticky first column */
  $('q-grid').addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const c = e.target.closest('td,th'), hid = c.parentNode.firstChild.getBoundingClientRect().right - c.getBoundingClientRect().left;
    if (hid > 0) c.closest('.bf-qwrap').scrollLeft -= hid;
  });
  $('q-clear').addEventListener('click', () => { parts.forEach(a => { a.by = []; }); gone.clear(); all(); });
  $('q-names').addEventListener('click', () => { const h = $('q-edit').hidden = !$('q-edit').hidden; $('q-names').setAttribute('aria-expanded', !h); });
  $('q-add').addEventListener('click', () => {
    let name = 'New part'; for (let i = 2; parts.some(a => a.name === name); i++) name = 'New part ' + i;
    parts.push({ base: '', name: name, by: [] }); all();
    const f = $('q-parts').lastElementChild.querySelector('input'); f.focus(); f.select();
  });
  ['Backend', 'Frontend', 'Mobile', 'CTO'].forEach(add); all();
})();
