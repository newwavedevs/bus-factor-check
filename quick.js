/* The quick check, no file needed (29 Dec 2026, third version): role, how many, name, what they are responsible for. The answer is under the form.
   Everything stays in the page: names are written with textContent and are never stored or sent. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('quick')) return;
  const MAX_PEOPLE = 12, MAX_PARTS = 30, LONGEST = 28, AGENCY = 'Outside agency';
  /* role: [name in a sentence, the parts it usually looks after]. A starting guess. */
  const ROLES = {
    'Backend': ['backend engineer', ['Payments', 'Login']],
    'Frontend': ['frontend engineer', ['Main screens']],
    'Full-stack': ['full-stack engineer', ['Login', 'Main screens']],
    'Mobile': ['mobile engineer', ['Mobile app']],
    'Firmware': ['firmware engineer', ['Devices and firmware']],
    'DevOps': ['DevOps engineer', ['Releases', 'Servers']],
    'IT manager': ['IT manager', ['Servers', 'Backups', 'Passwords and access']],
    'QA': ['QA engineer', ['Testing']],
    'Data': ['data engineer', ['Reports', 'Database']],
    'AI': ['AI engineer', ['AI features']],
    'Team lead': ['team lead', ['Payments', 'Releases']],
    'CTO': ['CTO', ['Login', 'Releases']],
    'Founder': ['founder', ['Product planning']],
    'Product': ['product manager', ['Product planning']],
    'Designer': ['designer', ['Design']],
    'Marketing': ['marketing manager', ['Marketing', 'Website']],
    'Support': ['support manager', ['Customer support']],
    [AGENCY]: ['outside agency', []],
    'Other': ['team member', []]
  };
  /* the parts offered in the list, with the words people look for them by. # is a heading in the list, * is found only by the search.
     A word belongs here only if it is the same thing as the part. A courier app or an old system is a part of its own: if it led to Mobile app or Database,
     two people who each look after a different thing would count as cover for each other. */
  const CATALOG = [], GROUPS = {};
  `# Money and orders
Payments: pay payment processing stripe paypal adyen card cards psp refund refunds money bank banks fees in-app purchases
Billing: invoice invoices invoicing subscription subscriptions plans paywall vat tax taxes
Checkout: cart basket shop store online store e-commerce ecommerce shopify coupon coupons promo codes discount discounts
Orders: order management order processing
Delivery: shipping shipment shipments deliveries dispatch dispatching couriers fulfilment fulfillment
Product catalog: products product pages listing listings items menu restaurant menu prices
Warehouse and stock: wms inventory barcode barcodes picking
ERP and accounting: erp sap odoo netsuite dynamics bookkeeping
* Payroll: salary salaries payslip payslips wages
* Pricing and quotes: pricing rules quote rates premium calculation tariffs
# Customers
Login: password sign-in signin sign in sign-on single sign-on sign up signup log in auth authentication password reset sso registration two-factor 2fa student login customer login user login
User accounts: profile profiles settings users members roles permissions access rights my account player accounts
Customer records: customer data client data client records patient data patient records medical records employee data employee records personal data
Customer support: customer service help desk helpdesk support tickets call center
Emails and notifications: email mail e-mail newsletter email campaigns push sms alerts reminders smtp sendgrid
* KYC checks: aml identity identity check id verification
* Fraud checks: fraud detection fraud prevention
# What people see
Main screens: ui interface frontend front-end front end pages web app
Mobile app: ios android iphone phone tablet react native flutter swift kotlin
Admin panel: back office backoffice internal tools
Website: marketing site landing page homepage home page theme cms blog wordpress
Content: articles news posts texts
Reports: reporting analytics google analytics dashboard dashboards statistics stats charts bi numbers metrics kpi
Search: filter filters elasticsearch
Chat: messages messaging inbox live chat
Booking: calendar appointments schedule scheduling timetable reservations online booking course booking
Maps and tracking: map gps geo location live tracking shipment tracking
Documents: docs document files file uploads upload pdf attachments
AI features: chatbot bot llm chatgpt claude openai ai assistant
Translations: localization localisation i18n multilingual language languages
* Learning platform: lms moodle courses lessons exams quizzes certificates grading
* Gameplay: game mechanics levels unity unreal
# Behind the scenes
Releases: deploy deployment ci cd pipeline build rollback ship updates publishing app store google play
Servers: server hosting aws cloud azure gcp gpu infrastructure kubernetes docker devops domain dns
Database: sql postgres postgresql mysql mongodb
Monitoring: logs incidents outage uptime on-call errors sentry performance speed
Backups: restore recovery disaster recovery
Security: cyber security vulnerabilities encryption
Compliance: gdpr privacy hipaa iso 27001 soc 2 audit audits regulatory regulation
Passwords and access: credentials logins company accounts admin rights licences licenses domain names app store account
Integrations: third-party third party partners plugins connectors hubspot salesforce zapier slack sync
Devices and firmware: device hardware embedded iot bluetooth sensors electronics
Testing: automated tests qa quality test bugs
* Public API: api rest graphql webhooks endpoints
* AI models: machine learning ml training training data fine-tuning inference
* Machines and PLC: machine machine software scada cnc
* Computers and network: laptops printers wifi windows microsoft 365 office it support
# Planning
Product planning: roadmap backlog priorities specs requirements
Design: ux figma prototype layout brand
Marketing: ads ad campaigns google ads social media facebook instagram seo`.split('\n').reduce((g, x) => {
    if (x[0] === '#') return x.slice(2);
    const rare = x[0] === '*', at = x.indexOf(': '), name = x.slice(rare ? 2 : 0, at); CATALOG.push({ name: name, words: x.slice(at + 2), rare: rare }); GROUPS[name] = g; return g;
  }, '');
  /* money, customer data and access first: the same order the page advises. Then what the visitor typed, because that is often the heart of the business */
  const URGENT = ['Payments', 'Customer records', 'Login', 'Security', 'Passwords and access', 'Database', 'Servers', 'Backups', 'User accounts', 'Orders', 'Billing', 'Checkout', 'Payroll', 'KYC checks', 'Fraud checks'];
  const NTH = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ');
  /* row: {role, people, spare: people taken off by a smaller number, back if it grows again, and its nodes}; person: {row, name, parts (names), own: the visitor changed the parts, and its nodes}.
     The nodes are made once and then only updated, so a click or a Tab never loses its target. */
  let rows = [], wait = 0, removed = null, filled = null, ready = false, changed = false, report = '';

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (cls, text, label, act) => { const b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', () => { act(); }); return b; };
  const team = () => rows.reduce((a, r) => a.concat(r.people), []);
  const allParts = () => Array.from(new Set(team().reduce((a, p) => a.concat(p.parts), [])));
  const nth = p => { const l = team().filter(x => x.row.role === p.row.role); return l.length > 1 ? l.indexOf(p) + 1 : 0; };
  const label = p => { const r = ROLES[p.row.role][0]; return p.name || big(r) + (nth(p) ? ' ' + nth(p) : ''); };
  const byRole = p => 'the ' + (nth(p) ? NTH[nth(p) - 1] + ' ' : '') + ROLES[p.row.role][0];
  const big = x => x[0].toUpperCase() + x.slice(1);
  const inText = p => p.name || byRole(p);
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const few = a => and(a.length > 4 ? a.slice(0, 3).concat(a.length - 3 + ' more parts') : a);
  const plenty = () => team().length >= MAX_PEOPLE;
  const known = name => CATALOG.some(c => c.name === name);
  /* the visitor has only set the number: we filled in the same parts for everybody in this role */
  const assumed = row => row.people.length > 1 && row.people[0].parts.length > 0 && !row.people.some(p => p.own);
  const mouse = () => matchMedia('(hover: hover)').matches;

  const off = (b, no) => { if (no) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  const usual = role => ROLES[role][1].slice();
  function addPerson(row) {
    if (plenty()) return;
    const p = row.spare.pop() || person(row);
    /* once a person in this role was changed by hand, our guess was wrong here, so the next one starts empty */
    if (!p.own) p.parts = row.people.some(x => x.own) ? [] : usual(row.role);
    if (row.people.push(p) && plenty()) filled = row; row.list.insertBefore(p.node, row.hint);
  }
  function addRow(role) { const row = makeRow(role); rows.push(row); $('q-team').append(row.node); addPerson(row); return row; }
  function setCount(row, n) {
    while (row.people.length > Math.max(1, n)) {
      /* people without a name go first */
      let i = row.people.length - 1; while (i > 0 && row.people[i].name) i--; if (row.people[i].name) i = row.people.length - 1;
      const p = row.people.splice(i, 1)[0]; if (chosen === p) close(false); p.node.remove(); row.spare.push(p);
    }
    while (row.people.length < n && !plenty()) addPerson(row);
    sync();
  }

  /* The smallest group whose leaving gives more than half of the parts nobody; of two such groups, the one that takes more parts with it. At most 12 people, so every group is tried. */
  function busGroup(people, parts) {
    const masks = parts.map(a => people.reduce((m, p, i) => p.parts.includes(a) ? m | 1 << i : m, 0));
    let best = people.length + 1, group = 0, most = 0;
    for (let g = 1; g < 1 << people.length; g++) {
      let size = 0; for (let x = g; x; x &= x - 1) size++;
      if (size > best) continue;
      const lost = masks.filter(m => !(m & ~g)).length;
      if (lost * 2 > parts.length && (size < best || lost > most)) { best = size; group = g; most = lost; }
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
      score = points(covered, n);
      const loses = people.map(p => ({ p: p, lost: solo.filter(a => p.parts.includes(a)) })).sort((a, b) => b.lost.length - a.lost.length);
      const risk = loses.filter(x => x.lost.length), fine = loses.filter(x => !x.lost.length), better = points(covered + 1, n), worst = loses[0].lost.length;
      const first = solo.includes('Payments') && 'Payments' || solo.find(a => !known(a) && /pay|bank|money/i.test(a)) || URGENT.find(a => solo.includes(a)) || risk.reduce((a, x) => a.concat(x.lost), []).find(a => !known(a)) || risk.length && risk[0].lost[0];
      /* high risk: a score below 5, or one person who is the only one for more than a third of the parts (a bus factor of 1 is always more than half) */
      level = score < 5 || worst * 3 > n ? 'low' : solo.length ? 'mid' : 'high';
      head = (level === 'low' ? 'High risk. ' : level === 'mid' ? 'Medium risk. ' : 'Low risk. ') + (!solo.length ? 'Every part you listed has at least two people.' : n === 1 ? 'Only one person can cover this part.' : level === 'low' && score > 4 ? big(inText(loses[0].p)) + ' is the only person for ' + worst + ' of ' + n + ' parts.' : solo.length + ' of ' + n + (solo.length === 1 ? ' parts has' : ' parts have') + ' only one person.');
      text = !solo.length ? 'Any one person can leave, and somebody still knows each part you listed. ' + (rows.some(assumed) ? 'We assumed that people in the same role know the same parts. Ask them if that is true.' : 'Check again when somebody joins or leaves.')
        : people.length === 1 ? 'One person holds the whole product. The first thing to fix: a second person who can cover ' + first + '. A 10 means every part has at least two people.'
        : 'Start with ' + first + (better > score ? ': once a second person can cover that part, your score goes from ' + score + ' to ' + better + '.' : ' and ask a second person to learn that part.') + (better === 10 ? '' : ' A 10 means every part has at least two people.');
      risk.forEach(x => list.push([label(x.p), few(x.lost) + ' would have nobody left.', true]));
      if (fine.length > 3 || !risk.length && fine.length > 1) list.push([risk.length ? 'Any one of the other ' + fine.length + ' people' : 'Any one person', 'Every part would still have somebody.', false]);
      else fine.forEach(x => list.push([label(x.p), x.p.parts.length ? 'Every part would still have somebody.' : 'No parts chosen yet.', false]));
      bus = 'Your bus factor is ' + g.length + ': ' + (g.length > 3 ? 'it would take ' + g.length + ' people leaving before more than half of the parts have nobody.' : 'if ' + and(g.map(inText)) + (g.length === 1 ? ' leaves' : ' leave') + ', more than half of the parts have nobody.')
        + (solo.length && g.length > 2 ? ' But one person leaving is already enough to lose a part.' : '');
      report = ['Team safety score: ' + score + ' out of 10', head + ' ' + text, '', 'If this person leaves'].concat(list.map(x => '- ' + x[0] + ': ' + x[1]), '', bus, '', 'Made with https://newwavedevs.com/bus-factor/').join('\n');
    }
    $('q-res').dataset.level = level; $('q-offer').textContent = level === 'high' ? 'Planning to grow the team?' : 'Need a second person for one of these parts?';
    /* written only when changed, so a screen reader hears each result once */
    [['q-score', score === null ? '?' : String(score)], ['q-say', score === null ? '' : 'Score ' + score + ' out of 10.'], ['q-head', head], ['q-text', text], ['q-bus', bus]].forEach(x => { if ($(x[0]).textContent !== x[1]) $(x[0]).textContent = x[1]; });
    Array.from($('q-bar').children).forEach((i, k) => { i.className = k < score ? 'on' : ''; });
    $('q-list').replaceChildren(...list.map(x => { const li = el('li', x[2] ? 'bf-qbad' : ''); li.append(el('b', '', x[0]), el('span', '', x[1])); return li; }));
    $('q-list').parentNode.hidden = !list.length;
    document.querySelectorAll('.bf-qnow').forEach(x => { x.hidden = score === null; x.dataset.level = level; x.firstElementChild.textContent = score; });
    if (ready) changed = true; mini();
  }

  function makeRow(role) {
    const row = { role: role, people: [], spare: [] }, node = el('div', 'bf-qrow'), sel = el('select'), wrap = el('div', 'bf-qsel'), count = el('div', 'bf-qcount'), cell = el('input');
    node.setAttribute('role', 'group');
    Object.keys(ROLES).forEach(r => sel.append(el('option', '', r))); sel.value = role; sel.setAttribute('aria-label', 'Role'); wrap.append(sel);
    sel.addEventListener('change', () => { row.role = sel.value; row.people.concat(row.spare).forEach(p => { if (!p.own) p.parts = usual(row.role); }); close(false); sync(); });
    const step = d => { if (typed() && typed() !== row.people.length) setCount(row, typed()); const n = row.people.length + d; if (n > 0 && (d < 0 || !plenty())) { stop(); setCount(row, n); cell.value = row.people.length; } };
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
    row.list = el('div', 'bf-qpeople'); row.hint = el('p', 'bf-qsame'); row.list.append(row.hint);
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
      const agency = row.role === AGENCY && n > 1; row.hint.hidden = !agency && !assumed(row);
      row.hint.textContent = agency ? 'Count an agency as one. If the contract ends, all of them leave at once.' : 'We assume each of them can look after these parts alone. Change it if not.';
      row.people.forEach(labels);
    });
    /* the limit is explained next to the row where it was reached */
    (full && filled && rows.includes(filled) ? filled.node : $('q-add').parentNode).after($('q-cap')); $('q-cap').hidden = !full; $('q-add').disabled = full;
    $('q-undo').hidden = !removed || team().length + removed.row.people.length > MAX_PEOPLE; if (removed) $('q-undo').textContent = 'Bring back ' + removed.row.role;
    result(); place();
  }

  /* the list of what one person is responsible for, with a search */
  const pick = $('q-pick'), find = $('q-find'), found = $('q-found');
  let chosen = null, shown = [];
  function open(p) {
    close(false); chosen = p; $('q-pickt').textContent = 'What is ' + inText(p) + ' responsible for?'; find.value = ''; pick.hidden = false; search(); p.does.setAttribute('aria-expanded', 'true'); place(); found.scrollTop = 0;
    /* a mouse goes straight to the search field; on a phone that would open the keyboard over the list */
    (mouse() ? find : pick).focus({ preventScroll: true }); pick.scrollIntoView({ block: 'nearest' }); mini();
  }
  function place() {
    if (!chosen) return;
    const r = chosen.does.getBoundingClientRect(), q = $('quick').getBoundingClientRect(), w = Math.min(420, q.width);
    pick.style.width = w + 'px'; pick.style.left = Math.max(0, Math.min(r.left - q.left, q.width - w)) + 'px'; pick.style.top = r.bottom - q.top + 6 + 'px';
  }
  function close(back) {
    if (!chosen) return; const b = chosen.does; chosen = null; shown = []; pick.hidden = true;
    b.setAttribute('aria-expanded', 'false'); if (back) b.focus({ preventScroll: true }); mini();
  }
  function toggle(name, on) {
    const listed = allParts();
    if (on && !listed.includes(name) && listed.length >= MAX_PARTS) return limits();
    chosen.parts = chosen.parts.filter(a => a !== name).concat(on ? name : []); chosen.own = true;
    sync(); limits();
  }
  function limits() {
    const listed = allParts(), full = listed.length >= MAX_PARTS;
    shown.forEach(s => { s.box.checked = chosen.parts.includes(s.name); s.box.disabled = full && !listed.includes(s.name); }); $('q-full').hidden = !full;
  }
  let loose = false;
  function search() {
    const q = find.value.trim().toLowerCase().replace(/\s+/g, ' '), words = q.split(' ');
    /* "warehouse system" is the warehouse */
    const core = words.filter(w => !/^(systems?|software|platforms?|management|tools?)$/.test(w)), look = core.length ? core : words;
    const starts = (text, w) => (' ' + text.toLowerCase()).includes(' ' + w);
    const whole = (text, w) => { const t = ' ' + text.toLowerCase() + ' '; return [w, w + 's'].concat(/..s$/.test(w) ? w.slice(0, -1) : []).some(x => t.includes(' ' + x + ' ')); };
    const listed = allParts(), all = name => { const c = CATALOG.find(x => x.name === name); return name + ' ' + (c ? c.words : ''); };
    const names = listed.concat(CATALOG.filter(c => !listed.includes(c.name) && (q || !c.rare)).map(c => c.name));
    /* 0-4: the same thing, Enter ticks it. 5: only the beginning of a word fits, so "MES" is not taken for messages */
    const rank = name => !q || name.toLowerCase() === q ? 0 : name.toLowerCase().startsWith(q) ? 1 : look.every(w => whole(name, w)) || q.length > 2 && look.every(w => starts(name, w)) ? 2 : (' ' + all(name).toLowerCase() + ' ').includes(' ' + q + ' ') ? 3 : look.every(w => whole(all(name), w)) ? 4 : look.every(w => starts(all(name), w)) ? 5 : 9;
    let list = names.map(name => ({ name: name, r: rank(name) })).filter(x => x.r < 9);
    /* nothing fits as a whole: "gpu servers" still leads to Servers, below the button that adds what was typed */
    if (!list.length) list = names.map(name => ({ name: name, r: 9 - look.filter(w => w.length > 2 && !/^(and|the|for|our|with)$/.test(w) && whole(all(name), w)).length })).filter(x => x.r < 9);
    list.sort((a, b) => a.r - b.r); loose = !list.length || list[0].r > 4;
    shown = []; found.textContent = '';
    const mine = typed(), add = () => { if (mine.length && !list.some(o => o.name.toLowerCase() === q) && listed.length < MAX_PARTS) found.append(button('bf-qown', 'Add “' + mine.join('”, “') + '”', null, own)); };
    if (loose) { add(); if (list.length) found.append(el('p', '', 'Or choose a close one')); }
    let head = '';
    list.forEach((o, i) => {
      const h = q ? '' : i < listed.length ? 'Your product so far' : GROUPS[o.name]; if (h !== head) found.append(el('p', '', head = h));
      const lab = el('label'), box = el('input'); box.type = 'checkbox'; box.addEventListener('change', () => toggle(o.name, box.checked));
      lab.append(box, el('span', '', o.name)); found.append(lab); shown.push({ name: o.name, box: box });
    });
    if (!loose) add();
    if (!q) found.append(el('p', '', 'Something missing? Type it above.'));
    limits(); found.scrollTop = 0; cut();
  }
  /* the list always ends in the middle of a row, so it is clear that there is more below */
  function cut() {
    found.style.maxHeight = found.style.minHeight = ''; const room = found.clientHeight; if (found.scrollHeight <= room) return;
    const top = found.getBoundingClientRect().top - found.scrollTop; let end = 0;
    found.querySelectorAll('label').forEach(x => { const r = x.getBoundingClientRect(), at = r.top - top + r.height * .72; if (at <= room) end = at; });
    if (end) found.style.maxHeight = found.style.minHeight = end + 'px';
  }
  /* what the visitor typed, tidied up: "returns, kyc" is two parts, Returns and KYC */
  function typed() {
    return Array.from(new Set(find.value.split(',').map(x => {
      x = x.trim().replace(/\s+/g, ' '); if (x.length > LONGEST) x = x.slice(0, LONGEST + 1).replace(/\s\S*$/, '').slice(0, LONGEST);
      const same = allParts().concat(CATALOG.map(c => c.name)).find(n => n.toLowerCase() === x.toLowerCase()); if (same) return same;
      x = x.replace(/^it\b|\b(ai|aml|api|bi|cad|cms|cnc|crm|edi|erp|gps|gpu|hr|iot|kyc|lms|mes|pdf|plc|pos|sms|sql|vat|wms)\b/gi, m => m.toUpperCase()).replace(/\bios\b/gi, 'iOS').replace(/\biot\b/gi, 'IoT');
      return /^[^\W\dA-Z_][^A-Z]/.test(x) || /^\p{Ll}\p{Ll}/u.test(x) ? big(x) : x;
    }).filter(Boolean))).filter((x, i, l) => l.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i);
  }
  function own() {
    const list = typed(); if (!list.length) return;
    list.forEach(x => toggle(x, true)); find.value = ''; search(); (mouse() ? find : pick).focus({ preventScroll: true });
  }
  find.addEventListener('input', search);
  find.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; e.preventDefault(); if (!find.value.trim()) return;
    if (loose) return own();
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

  /* on a phone the result is below the form: after the first change a line at the bottom shows the score until the result itself is on the screen */
  function mini() { if (changed) $('q-mini').hidden = !!chosen || !allParts().length || $('q-score').getBoundingClientRect().bottom < innerHeight - 120; }
  $('q-mini').addEventListener('click', () => $('q-res').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  window.addEventListener('scroll', mini, { passive: true });

  let said = 0;
  $('q-copy').addEventListener('click', () => {
    const say = ok => { $('q-copy').textContent = !ok ? 'Could not copy' : team().some(p => p.name) ? 'Copied, with the names' : 'Copied'; clearTimeout(said); said = setTimeout(() => { $('q-copy').textContent = 'Copy this result'; }, 2500); };
    const old = () => { const t = el('textarea'); t.value = report; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ } t.remove(); $('q-copy').focus({ preventScroll: true }); say(ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(report).then(() => say(true), old); else old();
  });

  $('q-add').addEventListener('click', () => {
    close(false); const row = addRow(Object.keys(ROLES).find(r => !rows.some(x => x.role === r)) || 'Other');
    sync(); row.sel.focus({ preventScroll: true });
  });
  $('q-undo').addEventListener('click', () => {
    const row = removed.row, before = rows[removed.at]; removed = null;
    rows.splice(before ? rows.indexOf(before) : rows.length, 0, row); $('q-team').insertBefore(row.node, before ? before.node : null); sync(); row.sel.focus({ preventScroll: true });
  });
  ['Backend', 'Frontend', 'Mobile', 'CTO'].forEach(addRow); sync(); ready = true;
})();
