/* Tracers of the chapter "Introduction and Complexity". */
(function (root) {
  'use strict'; const T = root.DSATrace;
  const P = {
    single: { name: 'One loop', lines: ['count = 0;', 'for (i = 0; i < n; i++)', '    count++;'], total: n => n, f: 'n', o: 'O(n)' },
    square: { name: 'Two loops, one inside the other', lines: ['count = 0;', 'for (i = 0; i < n; i++)', '    for (j = 0; j < n; j++)', '        count++;'], f: 'n × n', o: 'O(n²)' },
    triangle: { name: 'The inner loop starts at i + 1', lines: ['count = 0;', 'for (i = 0; i < n; i++)', '    for (j = i + 1; j < n; j++)', '        count++;'], f: 'n(n − 1)/2', o: 'O(n²)' },
    half: { name: 'i becomes half each time', lines: ['count = 0;', 'for (i = n; i > 1; i = i / 2)', '    count++;'], f: 'floor(log₂ n)', o: 'O(log n)' }
  };
  T.algos['count-steps'] = {
    title: 'Count the steps of a loop', input: [{ name: 'kind', label: 'Program', value: 'triangle', options: Object.entries(P).map(([k, v]) => [k, v.name]) }, { name: 'n', label: 'n (1 to 6; for the last program up to 64)', value: '4', num: true }],
    run(x) {
      const p = P[x.kind]; if (!p) throw new Error('Choose a program.'); const n = T.int(x.n, 'n', 1, x.kind === 'half' ? 64 : 6), steps = []; let count = 0;
      const add = (cur, o, say) => steps.push({ say, view: [{ t: 'code', lines: p.lines, cur: [cur] }, { t: 'kv', o: Object.assign({ n }, o, { count }), m: { count: 'cur' } }] }); const last = p.lines.length - 1;
      add(0, {}, 'We start. count is 0. It will tell how many times the last line runs.');
      if (x.kind === 'single') for (let i = 0; i < n; i++) { count++; add(last, { i }, 'i is ' + i + '. The last line runs. count becomes ' + count + '.'); }
      if (x.kind === 'square') for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { count++; add(last, { i, j }, 'i is ' + i + ' and j is ' + j + '. The last line runs. count becomes ' + count + '.'); }
      if (x.kind === 'triangle') for (let i = 0; i < n; i++) { if (i + 1 >= n) { add(2, { i, j: i + 1 }, 'i is ' + i + '. j would start at ' + (i + 1) + ', which is not less than n. The inner loop does not run.'); continue; } for (let j = i + 1; j < n; j++) { count++; add(last, { i, j }, 'i is ' + i + ' and j is ' + j + '. The last line runs. count becomes ' + count + '.'); } }
      if (x.kind === 'half') for (let i = n; i > 1; i = Math.floor(i / 2)) { count++; add(last, { i }, 'i is ' + i + ', which is more than 1. The last line runs. count becomes ' + count + '. Then i becomes ' + Math.floor(i / 2) + '.'); }
      steps.push({ say: 'The loop ends. The last line ran ' + count + (count === 1 ? ' time' : ' times') + '. The formula is ' + p.f + '. So the time is ' + p.o + '.', view: [{ t: 'code', lines: p.lines, cur: [] }, { t: 'kv', o: { n, count }, m: { count: 'done' } }] }); return { steps, result: count };
    }
  };
  T.algos['linear-search'] = {
    title: 'Linear search', input: [{ name: 'a', label: 'Numbers (up to 10)', value: '7 3 9 4 6' }, { name: 'key', label: 'Search for', value: '4', num: true }],
    run(x) {
      const a = T.ints(x.a, { max: 10 }), key = T.int(x.key, 'The number to search', -999, 999), steps = [], m = {}; steps.push({ say: 'We look for ' + key + '. We start at position 0.', view: [{ t: 'arr', a }] });
      for (let i = 0; i < a.length; i++) { const v = Object.assign({}, m); if (a[i] === key) { v[i] = 'done'; steps.push({ say: 'a[' + i + '] is ' + a[i] + '. This is the number. Comparisons: ' + (i + 1) + '. The answer is position ' + i + '.', view: [{ t: 'arr', a, m: v, p: { [i]: 'i' } }] }); return { steps, result: [i, i + 1] }; } v[i] = 'cur'; steps.push({ say: 'a[' + i + '] is ' + a[i] + '. This is not ' + key + '. Go to the next position. Comparisons: ' + (i + 1) + '.', view: [{ t: 'arr', a, m: v, p: { [i]: 'i' } }] }); m[i] = 'off'; }
      steps.push({ say: 'There is no more element. ' + key + ' is not in the array. Comparisons: ' + a.length + '. This is the worst case.', view: [{ t: 'arr', a, m }] }); return { steps, result: [-1, a.length] };
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
