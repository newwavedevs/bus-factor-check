load('engine.js');
var B = BusFactor, ok = 0, bad = 0;
function eq(name, a, b) { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; print('FAIL ' + name + ': got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)); } }
function run(t, days, rm) { var m = B.build(B.parse(t)); return { m: m, r: B.analyse(m, days || 180, rm) }; }
// newest first, like git
var one = '@Ann|2026-06-02\n\nM\ta.js\n\n@Ann|2026-06-01\n\nA\ta.js\nA\tb.js\nA\tREADME.md\nA\tnode_modules/x.js\n';
var x = run(one); eq('one: files', x.r.total, 2); eq('one: bus', x.r.bus, 1); eq('one: solo', x.r.solo, 2);
x = run(one, 180, new Set(['ann'])); eq('ann removed: lost', x.r.lost, 2); eq('ann removed: bus 0', x.r.bus, 0);
// deleted files do not count; a file re-added gets a new first author
x = run('@Bob|2026-06-03\nA\ta.js\n@Ann|2026-06-02\nD\ta.js\nD\tb.js\n@Ann|2026-06-01\nA\ta.js\nA\tb.js\n');
eq('deleted', x.r.total, 1); eq('re-added author', x.m.files[0].authors, ['bob']);
// gone person: last commit over 180 days before the newest commit
x = run('@Bob|2026-06-03\nA\tb.js\n@Ann|2025-01-01\nA\ta.js\nA\tc.js\n'); eq('gone: lost', x.r.lost, 2); eq('gone: bus', x.r.bus, 0);
x = run('@Bob|2026-06-03\nA\tb.js\n@Ann|2025-01-01\nA\ta.js\nA\tc.js\n', 5000); eq('nobody gone', x.r.bus, 1);
// two people, equal halves: removing one leaves exactly half covered, paper stops only when MORE than half is lost
x = run('@Bob|2026-06-03\nA\tb.js\n@Ann|2026-06-01\nA\ta.js\n'); eq('halves', x.r.bus, 2);
// second author after enough changes: DOA(Bob, 10 changes, 1 other)=4.71; Ann=3.293+1.098+.164-.321*ln(11)=3.785, ratio .80 -> both
var t = ''; for (var i = 0; i < 10; i++) t += '@Bob|2026-06-0' + (i % 9 + 1) + '\nM\ta.js\n'; t += '@Ann|2026-05-01\nA\ta.js\n';
x = run(t); eq('two authors', x.m.files[0].authors.slice().sort(), ['ann', 'bob']);
// a single small edit does not make an author
x = run('@Bob|2026-06-03\nM\ta.js\n@Ann|2026-06-01\nA\ta.js\n'); eq('small edit', x.m.files[0].authors, ['ann']);
// bots, CRLF, BOM, quoted path, name with a pipe
x = run('\uFEFF@dependabot[bot]|2026-06-05\r\nM\ta.js\r\n@A|B|2026-06-03\r\nA\ta.js\r\nA\t"caf\\303\\251.js"\r\n');
eq('bots', x.m.bots, 1); eq('pipe name', x.m.people.has('a|b'), true); eq('utf path', x.m.files.map(function (f) { return f.path; }).sort(), ['a.js', 'café.js']);
eq('robot-like human kept', run('@Abbot Lee|2026-06-01\nA\ta.js\n').m.people.size, 1);
x = run('@Bob|2026-06-03\nR100\ta.js\tsrc/a.js\nC100\ta.js\tz.js\n@Ann|2026-06-01\nA\ta.js\n');
eq('rename keeps author', x.m.files.filter(function (f) { return f.path === 'src/a.js'; })[0].authors, ['ann']); eq('rename drops old path', x.r.total, 2);
eq('garbage', B.build(B.parse('hello\nworld')).files.length, 0);
x = run('@Claude|2026-06-04\nM\ta.js\n@Obvious|2026-06-03\nA\tb.js\n@Claude Paroz|2026-06-02\nA\ta.js\n');
eq('agent accounts are not people', x.m.people.size, 1); eq('agent-only file is not counted', x.r.total, 1);
x = run('@Bob|2037-01-01\nA\ta.js\n@Ann|2026-06-01\nA\tb.js\n');
eq('a future date does not push others out', x.r.here.size, 2);
print(ok + ' passed, ' + bad + ' failed');
