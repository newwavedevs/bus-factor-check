(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = window.BusFactor;
  var all = false, model = null, removed = new Set(), away = 180, isSample = false, now = null, seen = [], hand = null;
  function pct(n, t) { if (!t) return '0%'; var p = 100 * n / t; return n && p < 1 ? '<1%' : (n < t && p > 99 ? '>99%' : Math.round(p) + '%'); }
  function say(t, err) { $('msg').textContent = t || ''; $('msg').className = 'msg' + (err ? ' err' : ''); }
  /* An error hides the previous result, so its numbers are not read as the new file's. */
  function fail(t) { $('out').hidden = true; say(t, true); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bar(box, ok, solo, lost) { [ok, solo, lost].forEach(function (n, i) { box.children[i].style.flexGrow = n; }); }

  function read(buf) {
    var b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    var enc = b[0] === 0xFF && b[1] === 0xFE ? 'utf-16le' : b[0] === 0xFE && b[1] === 0xFF ? 'utf-16be' : 'utf-8';
    return new TextDecoder(enc).decode(buf);
  }
  function load(text, sample) {
    var m = B.build(B.parse(text));
    if (!m.commits) return fail('This does not look like the output of the command above. Copy the command as it is, run it inside the repository and try the new file.');
    if (!m.files.length) return fail('The history is there, but no source files were found in it. Check that you ran the command in the right repository.');
    model = m; all = false; removed = new Set(); isSample = !!sample; seen = [];
    say(''); $('sample').hidden = !sample; $('out').hidden = false; draw();
    $('out').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function verdict(r) {
    var people = r.here.size, t = r.total;
    if (!people) return ['Nobody who knows this code is left.', 'Every file counted here was last understood by someone who is gone.'];
    if (r.bus === 0) return ['Most of this code has already lost the people who knew it.', pct(r.lost, t) + ' of the files have nobody left who knows them. The team is working on code that people before them wrote.'];
    if (people === 1) return ['One person holds the whole codebase.', removed.size ? 'With the others gone, one active committer is left for ' + pct(r.known, t) + ' of the files, and the rest have nobody.' : 'There is only one active committer. If they leave or fall ill, nobody else has worked in this code recently.'];
    if (r.bus === 1) return ['One resignation would put this codebase in trouble.', 'If ' + model.people.get(r.order[0]).name + ' leaves, more than half of the files will have nobody who knows them.'];
    if (r.bus === 2) return ['Two people hold this codebase together.', 'If both leave, more than half of the files will have nobody who knows them. ' + pct(r.solo, t) + ' of the files already depend on one person.'];
    return ['It would take ' + r.bus + ' people leaving to lose most of this code.', pct(r.solo, t) + ' of the files still depend on one person, so check which ones they are.'];
  }

  function draw() {
    var full = B.analyse(model, away), r = now = B.analyse(model, away, removed), v = verdict(r), t = r.total;
    $('bus').textContent = r.bus; $('verdict').textContent = v[0]; $('explain').textContent = v[1];
    var ok = r.known - r.solo; bar($('cover'), ok, r.solo, r.lost);
    $('l-ok').textContent = pct(ok, t); $('l-solo').textContent = pct(r.solo, t); $('l-lost').textContent = pct(r.lost, t);
    $('cover').setAttribute('aria-label', pct(ok, t) + ' known to two or more people, ' + pct(r.solo, t) + ' known to one person, ' + pct(r.lost, t) + ' known to nobody still here');

    var ul = $('people'), focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null; ul.textContent = '';
    seen = Array.from(full.count.entries()).sort(function (a, b) { return b[1].files - a[1].files; }).slice(0, all ? 200 : 10);
    $('allpeople').hidden = all || full.count.size <= 10;
    seen.forEach(function (e) {
      var k = e[0], out = removed.has(k), li = el('li', out ? 'out' : ''), lab = el('label'), cb = el('input');
      cb.type = 'checkbox'; cb.checked = !out; cb.dataset.k = k;
      cb.addEventListener('change', function () { if (cb.checked) removed.delete(k); else removed.add(k); draw(); });
      var c = r.count.get(k) || { files: 0, solo: 0 };
      lab.append(cb, el('span', 'n', model.people.get(k).name), el('small', '', out ? 'gone' : c.solo ? c.solo.toLocaleString('en-US') + (c.solo === 1 ? ' file' : ' files') + ' only they know' : 'nothing only they know'));
      li.append(lab); ul.append(li); if (focus === k) cb.focus();
    });
    if (!seen.length) ul.append(el('li', '', 'Nobody has committed within the period you chose.'));
    $('reset').hidden = !removed.size;

    var al = $('areas'); al.textContent = '';
    B.areas(model, r).slice(0, 10).forEach(function (a) {
      var li = el('li'), row = el('div', 'r'), risk = a.lost + a.solo, b = el('div', 'cover');
      var nm = el('code', '', a.name); nm.title = a.name;
      row.append(nm, el('span', '', risk.toLocaleString('en-US') + ' of ' + a.files.toLocaleString('en-US') + ' files'));
      b.append(el('i', 'ok'), el('i', 'solo'), el('i', 'lost')); bar(b, a.files - risk, a.solo, a.lost);
      li.append(row, b); al.append(li);
    });

    plan(full, r);

    var weak = r.bus <= 2 || (r.solo + r.lost) / t > 0.5, nx = $('next'), leaving = hand && hand.h.untouched; nx.textContent = '';
    var d = el('div'); d.append(el('h3', '', leaving ? 'Need someone to take over the code nobody else knows?' : weak ? 'Need a second person who knows this code?' : 'Planning to add someone to this team?'),
      el('p', '', 'New Wave Devs adds a senior engineer to your team who works in your repository and your process. You interview them before you sign anything.'));
    var a = el('a', 'btn', 'See how it works'); a.href = 'https://newwavedevs.com/staff-augmentation-services/'; nx.append(d, a);
  }

  function names(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }
  function num(n, one, many) { return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many); }
  function plan(full, r) {
    var gone = Array.from(removed).filter(function (k) { return full.here.has(k); }).map(function (k) { return model.people.get(k).name; });
    $('hand').hidden = !gone.length; hand = null;
    if (!gone.length) return;
    var h = B.handover(model, full, r), many = gone.length > 1, who = names(gone);
    $('hand-h').textContent = 'What to hand over before ' + who + (many ? ' leave' : ' leaves');
    $('hand-w').hidden = $('copyplan').hidden = $('copyplan').nextElementSibling.hidden = !h.files; $('hand-n').textContent = '';
    if (!h.files) { $('hand-p').textContent = 'No file would lose its last active main author. Ask about deploys, accounts and work in progress all the same.'; return; }
    $('hand-p').textContent = num(h.files, 'file', 'files') + ' would have no active main author left. ' +
      (h.untouched === h.files ? 'Nobody else still active has changed any of them.' : h.untouched ? 'Nobody else still active has changed ' + h.untouched.toLocaleString('en-US') + ' of them, so start there.' : 'Someone still active has changed every one of them, so start by asking those people.');
    var tb = $('hand-t'), show = h.folders.slice(0, 12); tb.textContent = '';
    show.forEach(function (f) {
      var tr = el('tr'), th = el('th'), b = f.helpers[0]; th.scope = 'row'; th.append(el('code', '', f.name));
      tr.append(th, el('td', '', f.files.toLocaleString('en-US')), el('td', '', f.untouched.toLocaleString('en-US')),
        el('td', b ? '' : 'none', b ? model.people.get(b.key).name + ' (changed ' + b.files.toLocaleString('en-US') + ')' : 'Nobody yet: needs a new owner')); tb.append(tr);
    });
    var rest = h.folders.slice(12), left = rest.reduce(function (n, f) { return n + f.files; }, 0);
    $('hand-n').textContent = rest.length ? 'And ' + num(left, 'file', 'files') + ' in ' + num(rest.length, 'more folder', 'more folders') + '. The copied plan lists them all.' : '';
    hand = { who: who, many: many, h: h };
  }
  function planText() {
    var p = hand, cell = function (s) { return s.replace(/\|/g, '\\|').replace(/`/g, "'"); };
    var out = ['# Handover plan: ' + p.who + (isSample ? ' (example data)' : ''), '',
      num(p.h.files, 'file', 'files') + ' would have no active main author left. Nobody else still active has changed ' + p.h.untouched.toLocaleString('en-US') + ' of them.', '',
      '| Folder | Files | Nobody else has changed | Ask first | New owner | First change made together |', '|---|---|---|---|---|---|'];
    p.h.folders.forEach(function (f) { var b = f.helpers[0]; out.push('| `' + cell(f.name) + '` | ' + f.files + ' | ' + f.untouched + ' | ' + (b ? cell(model.people.get(b.key).name) + ' (changed ' + b.files + ')' : 'nobody yet') + ' |  |  |'); });
    out.push('', '## Before the last day', '', '- [ ] Every folder above has a new owner who agreed to it', '- [ ] The new owner made one change in each folder, reviewed by ' + p.who,
      '- [ ] How to deploy and how to roll back are written down', '- [ ] Accounts, keys and domains are moved to the team', '- [ ] Open branches and pull requests are finished, handed over or closed', '',
      'A name under "Ask first" means that person has changed some of the files before, perhaps long ago. Ask whether they know the code well enough to own it.', '', 'Made with https://newwavedevs.com/bus-factor/', '');
    return out.join('\n');
  }

  function summary() {
    var r = now, t = r.total;
    return 'Bus factor: ' + r.bus + '. ' + pct(r.solo, t) + ' of the code is known to one person, ' + pct(r.lost, t) + ' to nobody still on the team.' + (isSample ? ' (Example data.)' : '') + ' Checked with https://newwavedevs.com/bus-factor/';
  }
  function copy(text, btn, back) {
    function done() { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = back; }, 1600); }
    function old() { var x = el('textarea'); x.value = text; document.body.append(x); x.select(); var okay = document.execCommand('copy'); x.remove(); if (okay) done(); else btn.textContent = 'Select it and copy'; }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, old); else old();
  }
  function card() {
    document.fonts.ready.then(function () {
      var c = el('canvas'), x = c.getContext('2d'), r = now, t = r.total, W = c.width = 1200, H = c.height = 630, y = 398;
      x.fillStyle = '#0a0a09'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#b3b2ad'; x.font = '400 26px Geist, sans-serif'; x.fillText(isSample ? 'Our bus factor (example data)' : 'Our bus factor', 72, 96);
      x.fillStyle = '#ebfe00'; x.font = '500 250px Geist, sans-serif'; x.fillText(String(r.bus), 60, 318);
      var w = x.measureText(String(r.bus)).width, words = verdict(r)[0].split(' '), line = '', ly = 172;
      x.fillStyle = '#ededea'; x.font = '500 46px Geist, sans-serif';
      words.forEach(function (q) { if (x.measureText(line + q).width > W - 72 - (w + 120)) { x.fillText(line, w + 120, ly); ly += 58; line = ''; } line += q + ' '; }); x.fillText(line, w + 120, ly);
      var parts = [[r.known - r.solo, '#6f8f7a', 'known to 2 or more'], [r.solo, '#ebfe00', 'known to one person'], [r.lost, '#ff7a59', 'known to nobody left']], px = 72;
      parts.forEach(function (p) { var pw = (W - 144) * p[0] / t; x.fillStyle = p[1]; x.fillRect(px, y, Math.max(0, pw - 3), 44); px += pw; });
      parts.forEach(function (p, i) { var lx = 72 + i * 355; x.fillStyle = p[1]; x.fillRect(lx, 474, 16, 16); x.fillStyle = '#ededea'; x.font = '500 24px Geist, sans-serif'; x.fillText(pct(p[0], t), lx + 28, 491); var m = x.measureText(pct(p[0], t) + ' ').width; x.fillStyle = '#b3b2ad'; x.font = '400 24px Geist, sans-serif'; x.fillText(p[2], lx + 30 + m, 491); });
      x.fillStyle = '#92918c'; x.font = '400 24px Geist, sans-serif'; x.fillText('Check yours: newwavedevs.com/bus-factor', 72, 572);
      c.toBlob(function (b) { var a = el('a'); a.href = URL.createObjectURL(b); a.download = 'bus-factor.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, 'image/png');
    });
  }

  /* A made-up team of six. Fixed seed, so the example never changes. */
  function sample() {
    var s = 11, R = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, day = 864e5, start = Date.UTC(2024, 0, 8), out = [];
    var A = ['Maya Lind', 'Tom Reyes', 'Priya Shah', 'Jonas Weber', 'Ella Novak', 'Sam Carter'];
    var plan = [['src/billing', 34, [0], 1], ['src/auth', 18, [0, 3], .9], ['src/api', 46, [0, 1], .1], ['src/reports', 28, [4], 1], ['src/search', 22, [0], .9], ['web/checkout', 26, [2], .9], ['web/dashboard', 48, [2, 5], .1], ['web/components', 40, [2, 5], .1], ['jobs/import', 24, [4], 1], ['jobs/email', 14, [1], .9], ['infra/deploy', 12, [0], 1]];
    plan.forEach(function (p) { for (var i = 1; i <= p[1]; i++) { var f = p[0] + '/' + p[0].split('/')[1] + '_' + i + '.ts', o = p[2][Math.floor(R() * p[2].length)], at = R() * 380; out.push([at, A[o], 'A', f]);
      for (var k = 0; k < 16; k++) { var who = R() < p[3] ? o : p[2][Math.floor(R() * p[2].length)], d = at + R() * ((who === 4 ? 780 : who === 5 ? 915 : 1050) - at); out.push([d, A[who], 'M', f]); } } });
    return out.sort(function (a, b) { return b[0] - a[0]; }).map(function (e) { return '@' + e[1] + '|' + new Date(start + e[0] * day).toISOString().slice(0, 10) + '\n\n' + e[2] + '\t' + e[3]; }).join('\n');
  }

  function take(file) {
    if (!file) return;
    if (file.size > 400e6) return fail('This file is over 400 MB. Add a folder to the end of the command, for example: -- src');
    say('Reading ' + file.name + '…');
    file.arrayBuffer().then(function (b) { setTimeout(function () { try { load(read(b)); } catch (e) { fail('The file could not be read. Run the command again and try the new file.'); } }, 30); }, function () { fail('The browser could not open this file.'); });
  }
  $('file').addEventListener('change', function () { take(this.files[0]); this.value = ''; });
  ['dragover', 'dragenter'].forEach(function (n) { $('drop').addEventListener(n, function (e) { e.preventDefault(); this.classList.add('on'); }); });
  ['dragleave', 'drop'].forEach(function (n) { $('drop').addEventListener(n, function () { this.classList.remove('on'); }); });
  $('drop').addEventListener('drop', function (e) { e.preventDefault(); take(e.dataTransfer.files[0]); });
  $('demo').addEventListener('click', function () { load(sample(), true); });
  $('away').addEventListener('change', function () { away = +this.value; draw(); });
  $('reset').addEventListener('click', function () { removed = new Set(); draw(); });
  $('copycmd').addEventListener('click', function () { copy($('cmd').textContent, this, 'Copy'); });
  $('copyres').addEventListener('click', function () { copy(summary(), this, 'Copy the result as text'); });
  $('card').addEventListener('click', card);
  $('copyplan').addEventListener('click', function () { if (hand) copy(planText(), this, 'Copy the handover plan'); });
  $('allpeople').addEventListener('click', function () { all = true; draw(); });
  $('theme').addEventListener('click', function () { var r = document.documentElement, l = r.dataset.theme === 'dark'; r.dataset.theme = l ? 'light' : 'dark'; this.textContent = l ? 'Dark theme' : 'Light theme'; });
})();
(function () {
  var t = document.getElementById('osst'); if (!t) return;
  t.querySelectorAll('thead button').forEach(function (b, i) {
    b.addEventListener('click', function () {
      /* The sorted column turns round. A new one starts from the largest number, or from A when the table is not in A-Z order already. */
      var cur = b.parentNode.getAttribute('aria-sort'), asc = cur ? cur === 'descending' : i === 0 && !!t.querySelector('[aria-sort]'), dir = asc ? 1 : -1, val = function (r) { var s = r.children[i].textContent; return i ? parseFloat(s.replace(/,/g, '')) : s.toLowerCase(); };
      Array.from(t.tBodies[0].rows).sort(function (a, c) { var x = val(a), y = val(c); return (x < y ? -1 : x > y ? 1 : 0) * dir; }).forEach(function (r) { t.tBodies[0].append(r); });
      t.querySelectorAll('thead th').forEach(function (h) { h.removeAttribute('aria-sort'); }); b.parentNode.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
    });
  });
})();
