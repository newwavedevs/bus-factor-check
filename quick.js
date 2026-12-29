/* The quick check, no file needed (29 Dec 2026, second version): role, how many, name, what they are responsible for. The answer is under the form.
   Everything stays in the page: names are written with textContent and are never stored or sent. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('quick')) return;
  const MAX_PEOPLE = 12, MAX_PARTS = 20;
  /* role: [name in a sentence, the parts it usually looks after]. A starting guess. */
  const ROLES = {
    'Backend': ['backend engineer', ['Payments', 'Login', 'Reports']],
    'Frontend': ['frontend engineer', ['Main screens']],
    'Full-stack': ['full-stack engineer', ['Login', 'Main screens', 'Reports']],
    'Mobile': ['mobile engineer', ['Mobile app']],
    'DevOps': ['DevOps engineer', ['Releases', 'Servers and hosting']],
    'QA': ['QA engineer', ['Testing']],
    'Data': ['data engineer', ['Reports', 'Database']],
    'AI': ['AI engineer', ['AI features']],
    'Team lead': ['team lead', ['Payments', 'Releases']],
    'CTO': ['CTO', ['Login', 'Releases']],
    'Founder': ['founder', ['Product planning']],
    'Product': ['product manager', ['Product planning']],
    'Designer': ['designer', ['Design']],
    'Marketing': ['marketing manager', ['Website']],
    'Other': ['team member', []]
  };
  /* the parts offered in the list, with the words people look for them by */
  const CATALOG = `Payments: pay stripe paypal adyen card cards psp refund refunds money
Login: sign-in signin sign in sign up signup log in auth authentication password sso register registration two-factor 2fa
Main screens: ui interface frontend front-end front end pages dashboard web app
Mobile app: ios android iphone phone tablet react native flutter swift kotlin
Releases: deploy deployment ci cd pipeline build rollback ship updates publishing app store google play
Reports: analytics google analytics dashboards statistics stats charts bi numbers metrics kpi
Billing and invoices: subscription subscriptions plans pricing invoice tax vat
Checkout and cart: order basket shop store e-commerce ecommerce product catalog inventory stock coupon discount shipping
User accounts: profile profiles settings users customers
Roles and permissions: access rights admin
Admin panel: back office backoffice internal tools customer support help desk helpdesk tickets
Search: filter filters find elasticsearch
Notifications: push sms alerts reminders messages
Email sending: mail e-mail newsletter smtp sendgrid templates
Public API: backend back-end back end server endpoints rest graphql webhooks partners developers
Integrations: third-party crm hubspot salesforce zapier slack erp sync
Database: backend back-end back end sql postgres postgresql mysql mongodb data storage migrations
Servers and hosting: aws cloud azure gcp infrastructure kubernetes docker devops network domain dns
Monitoring: logs incidents outage uptime on-call errors sentry performance speed
Backups and recovery: restore disaster
Security: secrets keys vulnerabilities compliance encryption privacy gdpr
Data import and export: csv excel sync migration etl
File uploads: images photos video documents storage s3
Chat and messaging: inbox conversation comments
Booking and calendar: appointments schedule scheduling reservations events
Maps and location: gps geo tracking delivery routes
AI features: chatbot bot llm chatgpt claude openai machine learning ml recommendations agents
Testing: automated tests qa quality test bugs
Design: ux ui figma prototype layout brand
Product planning: roadmap backlog priorities specs requirements
Website: marketing site landing page cms blog wordpress seo domain
Onboarding: first steps tutorial welcome setup
Languages and translations: localization localisation i18n multilingual language`.split('\n').map(x => ({ name: x.split(': ')[0], words: x.split(': ')[1] }));
  /* money, access and customer data first: the same order the page advises */
  const URGENT = ['Payments', 'Login', 'Security', 'Database', 'Servers and hosting', 'Backups and recovery', 'User accounts', 'Roles and permissions', 'Billing and invoices', 'Checkout and cart'];
  const NTH = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ');
  /* row: {role, people, spare: people taken off by a smaller number, back if it grows again, and its nodes}; person: {row, name, parts (names), own: the visitor changed the parts, and its nodes}.
     The nodes are made once and then only updated, so a click or a Tab never loses its target. */
  let rows = [], wait = 0, removed = null;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (cls, text, label, act) => { const b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', () => { act(); }); return b; };
  const team = () => rows.reduce((a, r) => a.concat(r.people), []);
  const allParts = () => Array.from(new Set(team().reduce((a, p) => a.concat(p.parts), [])));
  const nth = p => { const l = team().filter(x => x.row.role === p.row.role); return l.length > 1 ? l.indexOf(p) + 1 : 0; };
  const label = p => { const r = ROLES[p.row.role][0]; return p.name || r[0].toUpperCase() + r.slice(1) + (nth(p) ? ' ' + nth(p) : ''); };
  const byRole = p => 'the ' + (nth(p) ? NTH[nth(p) - 1] + ' ' : '') + ROLES[p.row.role][0];
  const inText = p => p.name || byRole(p);
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const few = a => and(a.length > 4 ? a.slice(0, 3).concat(a.length - 3 + ' more parts') : a);
  const plenty = () => team().length >= MAX_PEOPLE;
  const mouse = () => matchMedia('(hover: hover)').matches;

  const off = (b, no) => { if (no) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  const usual = role => ROLES[role][1].slice();
  function addPerson(row) {
    if (plenty()) return;
    const p = row.spare.pop() || person(row); if (!p.own) p.parts = usual(row.role);
    row.people.push(p); row.list.insertBefore(p.node, row.hint);
  }
  function addRow(role) { const row = makeRow(role); rows.push(row); $('q-team').append(row.node); addPerson(row); return row; }
  function setCount(row, n) {
    while (row.people.length > Math.max(1, n)) {
      /* people without a name go first */
      let i = row.people.length - 1; while (i > 0 && row.people[i].name) i--; if (row.people[i].name) i = row.people.length - 1;
      const p = row.people.splice(i, 1)[0]; p.node.remove(); row.spare.push(p);
    }
    while (row.people.length < n && !plenty()) addPerson(row);
    sync();
  }

  /* The smallest group whose leaving gives more than half of the parts nobody. At most 12 people, so every group is tried. */
  function busGroup(people, parts) {
    const masks = parts.map(a => people.reduce((m, p, i) => p.parts.includes(a) ? m | 1 << i : m, 0));
    let best = people.length + 1, group = 0;
    for (let g = 1; g < 1 << people.length; g++) {
      let size = 0; for (let x = g; x; x &= x - 1) size++;
      if (size < best && masks.filter(m => !(m & ~g)).length * 2 > parts.length) { best = size; group = g; }
    }
    return people.filter((p, i) => group & 1 << i);
  }
  /* The score: the share of parts with at least two people, out of 10. A 10 only when there is no part with one person. */
  const points = (covered, n) => covered === n ? 10 : Math.min(9, Math.round(covered * 10 / n));

  function result() {
    clearTimeout(wait);
    const people = team(), parts = allParts(), n = parts.length, list = [];
    let score = null, level = 'none', head, text, bus = '';
    if (!n) { head = 'Choose what each person is responsible for.'; text = 'The score appears here.'; }
    else {
      const solo = parts.filter(a => people.filter(p => p.parts.includes(a)).length === 1), covered = n - solo.length;
      const g = busGroup(people, parts);
      score = points(covered, n); level = g.length < 2 || score < 5 ? 'low' : solo.length ? 'mid' : 'high';
      const loses = people.map(p => ({ p: p, lost: solo.filter(a => p.parts.includes(a)) })).sort((a, b) => b.lost.length - a.lost.length);
      const risk = loses.filter(x => x.lost.length), fine = loses.filter(x => !x.lost.length), better = points(covered + 1, n), first = URGENT.find(a => solo.includes(a)) || risk.length && risk[0].lost[0];
      head = (level === 'low' ? 'High risk. ' : level === 'mid' ? 'Medium risk. ' : 'Low risk. ') + (!solo.length ? 'Every part you listed has at least two people.' : n === 1 ? 'Only one person can cover this part.' : solo.length + ' of ' + n + (solo.length === 1 ? ' parts has' : ' parts have') + ' only one person.');
      text = !solo.length ? 'Any one person can leave, and somebody still knows each part you listed. Check again when somebody joins or leaves.'
        : people.length === 1 ? 'One person holds the whole product. The first thing to fix: a second person who can cover ' + first + '. A 10 means every part has at least two people.'
        : 'Start with ' + first + (better > score ? ': once a second person can cover that part, your score goes from ' + score + ' to ' + better + '.' : ' and ask a second person to learn that part.') + (better === 10 ? '' : ' A 10 means every part has at least two people.');
      risk.forEach(x => list.push([label(x.p), few(x.lost) + ' would have nobody left.', true]));
      if (fine.length > 3 || !risk.length && fine.length > 1) list.push([risk.length ? 'Any one of the other ' + fine.length + ' people' : 'Any one person', 'Every part would still have somebody.', false]);
      else fine.forEach(x => list.push([label(x.p), x.p.parts.length ? 'Every part would still have somebody.' : 'No parts chosen yet.', false]));
      bus = 'Your bus factor is ' + g.length + '. Higher is safer. ' + (g.length > 3 ? 'It would take ' + g.length + ' people leaving before more than half of the parts have nobody.' : 'If ' + and(g.map(inText)) + (g.length === 1 ? ' leaves' : ' leave') + ', more than half of the parts have nobody.');
    }
    $('q-res').dataset.level = level; $('q-offer').textContent = level === 'high' ? 'Planning to grow the team?' : 'Need a second person for one of these parts?';
    /* written only when changed, so a screen reader hears each result once */
    [['q-score', score === null ? '?' : String(score)], ['q-say', score === null ? '' : 'Score ' + score + ' out of 10.'], ['q-head', head], ['q-text', text], ['q-bus', bus]].forEach(x => { if ($(x[0]).textContent !== x[1]) $(x[0]).textContent = x[1]; });
    Array.from($('q-bar').children).forEach((i, k) => { i.className = k < score ? 'on' : ''; });
    $('q-list').replaceChildren(...list.map(x => { const li = el('li', x[2] ? 'bf-qbad' : ''); li.append(el('b', '', x[0]), el('span', '', x[1])); return li; }));
    $('q-list').parentNode.hidden = !list.length;
  }

  function makeRow(role) {
    const row = { role: role, people: [], spare: [] }, node = el('div', 'bf-qrow'), sel = el('select'), wrap = el('div', 'bf-qsel'), count = el('div', 'bf-qcount'), cell = el('input');
    node.setAttribute('role', 'group');
    Object.keys(ROLES).forEach(r => sel.append(el('option', '', r))); sel.value = role; sel.setAttribute('aria-label', 'Role'); wrap.append(sel);
    sel.addEventListener('change', () => { row.role = sel.value; row.people.forEach(p => { if (!p.own) p.parts = usual(row.role); }); close(false); sync(); });
    const step = d => { const n = row.people.length + d; if (n > 0 && (d < 0 || !plenty())) { stop(); setCount(row, n); cell.value = row.people.length; } };
    const less = button('', '−', null, () => step(-1)), more = button('', '+', null, () => step(1));
    cell.inputMode = 'numeric'; cell.maxLength = 2; cell.autocomplete = 'off'; cell.enterKeyHint = 'done';
    let timer = 0;
    const stop = () => clearTimeout(timer), typed = () => parseInt(cell.value, 10) || 0;
    const apply = () => { stop(); if (typed() && typed() !== row.people.length) { setCount(row, typed()); } cell.value = row.people.length; };
    cell.addEventListener('focus', () => cell.select());
    /* while typing the row only grows: 1 on the way to 12 must not take anybody off */
    cell.addEventListener('input', () => { cell.value = cell.value.replace(/\D/g, ''); stop(); timer = setTimeout(() => { if (typed() > row.people.length) { setCount(row, typed()); } }, 500); });
    cell.addEventListener('keydown', e => { if (e.key === 'Enter') { apply(); cell.select(); } });
    /* a little later, so the row does not move under a click that is under way */
    cell.addEventListener('blur', () => { stop(); timer = setTimeout(apply, 200); });
    count.append(less, cell, more);
    const x = button('bf-qx', '×', null, () => {
      if (rows.length < 2) return;
      stop(); close(false); removed = { row: row, at: rows.indexOf(row) }; rows = rows.filter(r => r !== row); node.remove(); sync(); $('q-undo').focus({ preventScroll: true });
    });
    row.list = el('div', 'bf-qpeople'); row.hint = el('p', 'bf-qsame', 'We assume they know the same parts. Change it if they do not.'); row.list.append(row.hint);
    node.append(wrap, count, row.list, x);
    return Object.assign(row, { node: node, sel: sel, cell: cell, less: less, more: more, x: x });
  }
  function person(row) {
    const p = { row: row, name: null, parts: [], own: false }, node = el('div', 'bf-qperson'), name = el('input'), does = button('bf-qdoes', null, null, () => { if (chosen === p) close(true); else open(p); });
    name.maxLength = 28; name.autocomplete = 'off'; name.enterKeyHint = 'done';
    name.addEventListener('input', () => { p.name = name.value.trim() || null; labels(p); clearTimeout(wait); wait = setTimeout(result, 400); });
    name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); });
    does.append(el('small', '', 'Responsible for'), el('span')); does.setAttribute('aria-haspopup', 'dialog'); does.setAttribute('aria-expanded', 'false');
    node.append(name, does); return Object.assign(p, { node: node, input: name, does: does });
  }
  function labels(p) {
    const list = p.parts.join(', ');
    p.input.placeholder = 'Name' + (p.row.people.length > 1 ? ' ' + (p.row.people.indexOf(p) + 1) : ''); p.input.setAttribute('aria-label', 'Name of ' + byRole(p));
    if (p.does.lastChild.textContent !== (list || 'Choose')) p.does.lastChild.textContent = list || 'Choose';
    p.does.setAttribute('aria-label', label(p) + ' is responsible for: ' + (list || 'nothing yet') + '. Change');
  }
  /* brings every label, number and button in line with the data */
  function sync() {
    const full = plenty();
    rows.forEach(row => {
      const n = row.people.length, name = ROLES[row.role][0];
      row.node.setAttribute('aria-label', row.role); row.cell.setAttribute('aria-label', 'How many: ' + row.role); if (document.activeElement !== row.cell) row.cell.value = n;
      row.less.setAttribute('aria-label', 'One ' + name + ' fewer, now ' + n); row.more.setAttribute('aria-label', 'One more ' + name + ', now ' + n); row.x.setAttribute('aria-label', 'Remove ' + row.role);
      off(row.less, n < 2); off(row.more, full); off(row.x, rows.length < 2);
      row.hint.hidden = n < 2 || row.people.some(p => p.own) || !row.people[0].parts.length;
      row.people.forEach(labels);
    });
    $('q-cap').hidden = !full; $('q-add').disabled = full;
    $('q-undo').hidden = !removed || team().length + removed.row.people.length > MAX_PEOPLE; if (removed) $('q-undo').textContent = 'Bring back ' + removed.row.role;
    result(); place();
  }

  /* the list of what one person is responsible for, with a search */
  const pick = $('q-pick'), find = $('q-find'), found = $('q-found');
  let chosen = null, shown = [];
  function open(p) {
    close(false); chosen = p; $('q-pickt').textContent = 'What is ' + inText(p) + ' responsible for?'; find.value = ''; pick.hidden = false; search(); p.does.setAttribute('aria-expanded', 'true'); place(); found.scrollTop = 0;
    /* a mouse goes straight to the search field; on a phone that would open the keyboard over the list */
    (mouse() ? find : pick).focus({ preventScroll: true }); pick.scrollIntoView({ block: 'nearest' });
  }
  function place() {
    if (!chosen) return;
    const r = chosen.does.getBoundingClientRect(), q = $('quick').getBoundingClientRect(), w = Math.min(420, q.width);
    pick.style.width = w + 'px'; pick.style.left = Math.max(0, Math.min(r.left - q.left, q.width - w)) + 'px'; pick.style.top = r.bottom - q.top + 6 + 'px';
  }
  function close(back) {
    if (!chosen) return; const b = chosen.does; chosen = null; shown = []; pick.hidden = true;
    b.setAttribute('aria-expanded', 'false'); if (back) b.focus({ preventScroll: true });
  }
  function toggle(name, on) {
    const known = allParts();
    if (on && !known.includes(name) && known.length >= MAX_PARTS) return limits();
    chosen.parts = chosen.parts.filter(a => a !== name).concat(on ? name : []); chosen.own = true;
    sync(); limits();
  }
  function limits() {
    const known = allParts(), full = known.length >= MAX_PARTS;
    shown.forEach(s => { s.box.checked = chosen.parts.includes(s.name); s.box.disabled = full && !known.includes(s.name); }); $('q-full').hidden = !full;
  }
  function search() {
    const q = find.value.trim().toLowerCase().replace(/\s+/g, ' '), words = q.split(' ');
    const has = (text, w) => { const t = ' ' + text.toLowerCase(); return t.includes(' ' + w) || w.length > 3 && w.endsWith('s') && t.includes(' ' + w.slice(0, -1)); };
    const known = allParts(), names = known.concat(CATALOG.map(c => c.name).filter(c => !known.includes(c)));
    const rank = name => { if (q && name.toLowerCase() === q) return -1; if (!q || name.toLowerCase().startsWith(q)) return 0; const c = CATALOG.find(x => x.name === name); return words.every(w => has(name, w)) ? 1 : words.every(w => has(name + ' ' + (c ? c.words : ''), w)) ? 2 : 3; };
    const list = names.map(name => ({ name: name, r: rank(name) })).filter(x => x.r < 3).sort((a, b) => a.r - b.r);
    shown = []; found.textContent = '';
    list.forEach((o, i) => {
      if (!q && known.length && (i === 0 || i === known.length)) found.append(el('p', '', i ? 'More parts to choose from' : 'Your product so far'));
      const lab = el('label'), box = el('input'); box.type = 'checkbox'; box.addEventListener('change', () => toggle(o.name, box.checked));
      lab.append(box, el('span', '', o.name)); found.append(lab); shown.push({ name: o.name, box: box });
    });
    if (q && !list.some(o => o.name.toLowerCase() === q) && known.length < MAX_PARTS) found.append(button('bf-qown', 'Add “' + find.value.trim() + '”', null, own));
    limits();
  }
  /* what the visitor typed; "Payments, Login" is two parts */
  function own() {
    const typed = find.value.split(',').map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean); if (!typed.length) return;
    typed.forEach(x => toggle(allParts().concat(CATALOG.map(c => c.name)).find(n => n.toLowerCase() === x.toLowerCase()) || x, true)); find.value = ''; search(); (mouse() ? find : pick).focus({ preventScroll: true });
  }
  find.addEventListener('input', search);
  find.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; e.preventDefault(); if (!find.value.trim()) return;
    if (!shown.length) return own();
    if (!shown[0].box.checked) toggle(shown[0].name, true);
    find.select();
  });
  pick.addEventListener('keydown', e => {
    const out = e.key === 'Tab' && (e.shiftKey ? e.target === find || e.target === pick : e.target === $('q-done'));
    if (e.key === 'Escape' || out) { e.preventDefault(); close(true); }
  });
  pick.addEventListener('focusout', e => { if (e.relatedTarget && !pick.contains(e.relatedTarget) && !e.relatedTarget.closest('.bf-qdoes')) close(false); });
  document.addEventListener('pointerdown', e => { if (chosen && !pick.contains(e.target) && !e.target.closest('.bf-qdoes')) close(false); });
  $('q-done').addEventListener('click', () => close(true));
  let wide = innerWidth;
  window.addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; close(false); } });

  $('q-add').addEventListener('click', () => {
    close(false); const row = addRow(Object.keys(ROLES).find(r => !rows.some(x => x.role === r)) || 'Other');
    sync(); row.sel.focus({ preventScroll: true });
  });
  $('q-undo').addEventListener('click', () => {
    const row = removed.row, before = rows[removed.at]; removed = null;
    rows.splice(before ? rows.indexOf(before) : rows.length, 0, row); $('q-team').insertBefore(row.node, before ? before.node : null); sync(); row.sel.focus({ preventScroll: true });
  });
  ['Backend', 'Frontend', 'Mobile', 'CTO'].forEach(addRow); sync();
})();
