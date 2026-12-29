/* Bus Factor Check: the calculation. No dependencies, no network calls.
   Authorship model: Avelino, Passos, Hora, Valente,
   "A Novel Approach for Estimating Truck Factors", ICPC 2016. */
(function (root) {
  'use strict';

  var CODE = new Set(('js jsx mjs cjs ts tsx mts cts vue svelte astro py pyi rb rake erb haml slim php go rs java kt kts scala groovy ' +
    'swift m mm c h cc cpp cxx hpp hh cs fs vb ex exs erl hrl eex heex leex dart lua pl pm r jl clj cljs cljc hs ml mli elm sql graphql gql ' +
    'proto sh bash zsh ps1 tf hcl css scss sass less html htm twig blade liquid hbs ejs pug jbuilder gradle cmake sol zig nim').split(' '));
  var SKIP_DIR = /(^|\/)(node_modules|bower_components|vendor|third_party|third-party|dist|build|out|coverage|\.next|\.nuxt|__snapshots__|__generated__|generated|Pods|\.yarn|migrations)\//i;
  var SKIP_FILE = /(\.min\.(js|css)|\.bundle\.js|\.snap|\.pb\.go|_pb2\.py|\.g\.dart|\.freezed\.dart|\.generated\.\w+|\.d\.ts)$/i;
  var BOT = /(\[bot\]|\bbot\b|-bot$|^bot-|^(dependabot|renovate|greenkeeper|github-actions|snyk-bot|semantic-release-bot|pre-commit-ci|weblate|crowdin|github)\b|^(claude( code)?|cursor agent|(github )?copilot|codex|openai codex|devin ai|google-labs-jules|obvious|perfloop agent)$)/i;

  function isCode(p) {
    if (SKIP_DIR.test(p) || SKIP_FILE.test(p)) return false;
    var base = p.slice(p.lastIndexOf('/') + 1);
    if (/^(Rakefile|Gemfile|Dockerfile|Makefile)$/.test(base)) return true;
    var dot = base.lastIndexOf('.');
    return dot > 0 && CODE.has(base.slice(dot + 1).toLowerCase());
  }
  function unquote(p) {
    if (p.charAt(0) !== '"') return p;
    p = p.slice(1, -1);
    if (!/\\/.test(p)) return p;
    var out = '';
    p = p.replace(/\\([0-7]{3})/g, function (_, o) { return '%' + ('0' + parseInt(o, 8).toString(16)).slice(-2); }).replace(/\\(.)/g, '$1');
    try { out = decodeURIComponent(p.replace(/%(?![0-9a-f]{2})/gi, '%25')); } catch (e) { out = p; }
    return out;
  }

  /* Reads: git log --no-merges -M --format="@%aN|%as" --name-status
     (newest commit first, as git prints it). */
  function parse(text) {
    var commits = [], cur = null, i = 0, n = text.length, bad = 0;
    while (i < n) {
      var e = text.indexOf('\n', i); if (e < 0) e = n;
      var line = text.slice(i, e); i = e + 1;
      if (line.charCodeAt(line.length - 1) === 13) line = line.slice(0, -1);
      if (!line) continue;
      if (line.charCodeAt(0) === 0xFEFF) line = line.slice(1);
      var h = line.charAt(0) === '@' ? /^@(.*)\|(\d{4}-\d\d-\d\d)$/.exec(line) : null;
      if (h) { cur = { a: h[1].trim() || 'Unknown', d: h[2], f: [] }; commits.push(cur); continue; }
      var t = line.indexOf('\t');
      var st = t > 0 ? line.slice(0, t) : '';
      if (cur && /^[AMDT]$/.test(st)) cur.f.push([st, unquote(line.slice(t + 1))]);
      else if (cur && /^[RC]\d*$/.test(st)) {
        var two = line.slice(t + 1).split('\t');
        if (two.length === 2) cur.f.push([st.charAt(0) === 'C' ? 'A' : 'R', unquote(two[st.charAt(0) === 'C' ? 1 : 0]), unquote(two[1])]);
      }
      else bad++;
    }
    return { commits: commits, bad: bad };
  }

  function dayNum(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; }

  /* Who can be called an author of each file that still exists. */
  function build(parsed) {
    var files = new Map(), people = new Map(), bots = 0, last = '', first = '9999';
    var tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10); /* a wrong clock can date a commit in the future */
    for (var i = parsed.commits.length - 1; i >= 0; i--) {
      var c = parsed.commits[i], bot = BOT.test(c.a);
      if (bot) bots++;
      if (c.d > last && c.d <= tomorrow) last = c.d;
      if (c.d < first) first = c.d;
      var key = c.a.toLowerCase();
      if (!bot) {
        var p = people.get(key);
        if (!p) { p = { name: c.a, commits: 0, last: c.d }; people.set(key, p); }
        p.commits++; if (c.d > p.last) p.last = c.d;
      }
      for (var j = 0; j < c.f.length; j++) {
        var st = c.f[j][0], path = c.f[j][1];
        if (st === 'D') { files.delete(path); continue; }
        if (st === 'R') { /* a move keeps the history; it adds no authorship */
          var to = c.f[j][2], old = files.get(path);
          files.delete(path); path = to;
          if (old && isCode(path)) files.set(path, old);
          if (old || !isCode(path)) continue;
          st = 'A';
        }
        if (!isCode(path)) continue;
        var f = files.get(path);
        if (!f || st === 'A') { f = { first: bot ? null : key, by: new Map() }; files.set(path, f); if (bot) continue; f.by.set(key, 1); continue; }
        if (!bot) f.by.set(key, (f.by.get(key) || 0) + 1);
      }
    }
    var list = [];
    files.forEach(function (f, path) {
      var total = 0; f.by.forEach(function (n) { total += n; });
      if (!total) return;
      var doa = [], max = 0;
      f.by.forEach(function (dl, a) {
        var v = 3.293 + 1.098 * (f.first === a ? 1 : 0) + 0.164 * dl - 0.321 * Math.log(1 + total - dl);
        doa.push([a, v]); if (v > max) max = v;
      });
      var au = doa.filter(function (x) { return x[1] / max > 0.75 && x[1] >= 3.293; }).map(function (x) { return x[0]; });
      if (!au.length) { doa.sort(function (x, y) { return y[1] - x[1]; }); au = [doa[0][0]]; }
      list.push({ path: path, authors: au, by: f.by });
    });
    return { files: list, people: people, first: first, last: last || first, commits: parsed.commits.length, bots: bots, bad: parsed.bad };
  }

  /* awayDays: no commit for this long before the newest commit = treated as gone. */
  function analyse(m, awayDays, removed) {
    removed = removed || new Set();
    var end = dayNum(m.last), here = new Set();
    m.people.forEach(function (p, k) { if (end - dayNum(p.last) <= awayDays && !removed.has(k)) here.add(k); });
    var total = m.files.length, count = new Map(), known = 0, solo = 0, areas = new Map(), live = [];
    m.files.forEach(function (f) {
      var a = f.authors.filter(function (x) { return here.has(x); });
      live.push(a);
      if (a.length) known++;
      if (a.length === 1) solo++;
      a.forEach(function (x) {
        var c = count.get(x) || { files: 0, solo: 0 }; c.files++; if (a.length === 1) c.solo++; count.set(x, c);
      });
    });
    /* Greedy removal, as in the paper: until more than half of the files have no author left. */
    var order = [], left = live.map(function (a) { return new Set(a); }), covered = known, cnt = new Map();
    count.forEach(function (c, k) { cnt.set(k, c.files); });
    while (total && covered * 2 >= total && cnt.size) {
      var best = null, bn = -1;
      cnt.forEach(function (n, k) { if (n > bn) { bn = n; best = k; } });
      if (bn <= 0) break;
      cnt.delete(best); order.push(best);
      left.forEach(function (s) { if (s.delete(best) && !s.size) covered--; });
    }
    return { total: total, known: known, solo: solo, lost: total - known, bus: order.length, order: order, here: here, count: count, live: live };
  }

  /* Files that lose their last active main author when the people in `removed` go, by folder.
     before / after = analyse() without and with `removed`. */
  function handover(m, before, after) {
    var lost = [], out = [], other = null, total = 0, untouched = 0;
    m.files.forEach(function (f, i) { if (before.live[i].length && !after.live[i].length) lost.push(f); });
    var g = null, depth;
    for (depth = 1; depth <= 4; depth++) {
      g = new Map();
      lost.forEach(function (f) {
        var parts = f.path.split('/'); parts.pop();
        var k = parts.slice(0, depth).join('/') || '(root)';
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(f);
      });
      var biggest = 0; g.forEach(function (x) { biggest = Math.max(biggest, x.length); });
      if (g.size >= 5 && biggest < lost.length * 0.6) break;
    }
    g.forEach(function (fs, name) {
      var who = new Map(), none = 0;
      fs.forEach(function (f) {
        var any = false;
        f.by.forEach(function (n, k) {
          if (!after.here.has(k)) return;
          any = true; var w = who.get(k) || { key: k, files: 0, changes: 0 }; w.files++; w.changes += n; who.set(k, w);
        });
        if (!any) none++;
      });
      var helpers = Array.from(who.values()).sort(function (a, b) { return b.files - a.files || b.changes - a.changes; });
      total += fs.length; untouched += none;
      out.push({ name: name, files: fs.length, untouched: none, helpers: helpers });
    });
    /* code nobody else has changed comes first */
    out.sort(function (a, b) { return b.untouched - a.untouched || b.files - a.files || (a.name < b.name ? -1 : 1); });
    return { files: total, untouched: untouched, folders: out };
  }

  function areas(m, r) {
    var depth = 1, best = null;
    for (depth = 1; depth <= 4; depth++) {
      var g = new Map();
      m.files.forEach(function (f, i) {
        var parts = f.path.split('/'); parts.pop();
        var k = parts.slice(0, depth).join('/') || '(root)';
        var x = g.get(k) || { name: k, files: 0, lost: 0, solo: 0, top: new Map() };
        var a = r.live[i]; x.files++;
        if (!a.length) x.lost++; else if (a.length === 1) x.solo++;
        a.forEach(function (p) { x.top.set(p, (x.top.get(p) || 0) + 1); });
        g.set(k, x);
      });
      best = Array.from(g.values());
      var biggest = Math.max.apply(null, best.map(function (x) { return x.files; }).concat(0));
      if (best.length >= 8 && biggest < m.files.length * 0.6) break;
    }
    return best.filter(function (x) { return x.files >= Math.max(3, m.files.length * 0.005); })
      .sort(function (a, b) { return (b.lost + b.solo) - (a.lost + a.solo); });
  }

  root.BusFactor = { parse: parse, build: build, analyse: analyse, areas: areas, handover: handover, isCode: isCode };
})(typeof globalThis !== 'undefined' ? globalThis : this);
