/* Lets the practice database (SQLite, in the browser) accept the MySQL commands in the CBSE syllabus.
   translate(statement, db) returns one of:
   {sql}  run this statement     {table:{columns,rows}}  show this result
   {message}  show this text     {error}  show this problem */
(function (root) {
  'use strict';
  const q = s => "'" + String(s).replace(/'/g, "''") + "'";
  const bare = s => s.replace(/[`"]/g, '').trim();
  function rows(db, sql) { const r = db.exec(sql); return r.length ? r[0].values : []; }
  function tables(db) { return rows(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map(r => r[0]); }
  function find(db, name) { return tables(db).find(t => t.toLowerCase() === bare(name).toLowerCase()); }
  function split(text) {
    const out = []; let cur = '', quote = '';
    const clean = text.replace(/\/\*[\s\S]*?\*\//g, ' ');
    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (quote) { cur += c; if (c === quote) quote = ''; continue; }
      if (c === "'" || c === '"' || c === '`') { quote = c; cur += c; continue; }
      if ((c === '-' && clean[i + 1] === '-') || c === '#') { while (i < clean.length && clean[i] !== '\n') i++; cur += '\n'; continue; }
      if (c === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  /* The type as DESCRIBE of MySQL 8 shows it: INTEGER and INT(11) are int, CHAR is char(1), NUMERIC is decimal. */
  function shown(type) { return String(type).toLowerCase().replace(/\s+/g, '').replace(/^integer/, 'int').replace(/^((?:tiny|small|medium|big)?int)\(\d+\)/, '$1').replace(/^character/, 'char').replace(/^char$/, 'char(1)').replace(/^(dec|numeric|fixed)(?!imal)/, 'decimal').replace(/^decimal$/, 'decimal(10,0)').replace(/^decimal\((\d+)\)$/, 'decimal($1,0)').replace(/^bool(ean)?$/, 'tinyint(1)'); }
  function describe(db, name) {
    const t = find(db, name); if (!t) return { error: "Table '" + bare(name) + "' doesn't exist." };
    const unique = new Set();
    rows(db, 'PRAGMA index_list(' + q(t) + ')').forEach(i => { if (i[2] && i[3] === 'u') { const c = rows(db, 'PRAGMA index_info(' + q(i[1]) + ')'); if (c.length === 1) unique.add(c[0][2]); } });
    return { table: { columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], rows: rows(db, 'PRAGMA table_info(' + q(t) + ')').map(c => [c[1], shown(c[2]), c[3] || c[5] ? 'NO' : 'YES', c[5] ? 'PRI' : unique.has(c[1]) ? 'UNI' : '', c[4], '']) } };
  }
  const syntax = (near, more) => ({ error: "You have an error in your SQL syntax near '" + String(near).trim().split(/\s+/).slice(0, 4).join(' ') + "'." + (more ? ' ' + more : '') });
  /* In MySQL "text" is a value like 'text', never the name of a column. */
  const single = s => s.replace(/'(?:[^']|'')*'|`[^`]*`|"((?:[^"]|"")*)"/g, (all, inside) => inside === undefined ? all : q(inside.replace(/""/g, '"')));
  /* The same command with the letters inside quotes hidden, so that a search finds only SQL words. */
  const mask = s => s.replace(/'(?:[^']|'')*'/g, x => "'" + '·'.repeat(x.length - 2) + "'");
  function commas(s) { const m = mask(s), out = []; let deep = 0, from = 0; for (let i = 0; i <= m.length; i++) { if (m[i] === '(') deep++; else if (m[i] === ')') deep--; else if (i === m.length || (m[i] === ',' && !deep)) { out.push(s.slice(from, i).trim()); from = i + 1; } } return out; }
  function look(db, t) {
    const list = rows(db, 'PRAGMA table_info(' + q(t) + ')'), uniq = [];
    rows(db, 'PRAGMA index_list(' + q(t) + ')').forEach(i => { if (i[2] && i[3] === 'u') uniq.push(rows(db, 'PRAGMA index_info(' + q(i[1]) + ')').map(c => c[2])); });
    return { cols: list.map(c => ({ name: c[1], type: c[2], nn: !!c[3] || !!c[5], def: c[4] })), pk: list.filter(c => c[5]).sort((a, b) => a[5] - b[5]).map(c => c[1]), uniq, fks: rows(db, 'PRAGMA foreign_key_list(' + q(t) + ')').map(f => ({ from: f[3], table: f[2], to: f[4], rule: ' ON UPDATE ' + f[5] + ' ON DELETE ' + f[6] })) };
  }
  /* ALTER TABLE: the changed table is built again, because SQLite cannot do all that MySQL can. */
  function alter(db, t, text) {
    const x = look(db, t), old = x.cols.map(c => c.name), same = (a, b) => a.toLowerCase() === b.toLowerCase(), has = n => x.cols.find(c => same(c.name, n)); let r;
    const add = def => {
      const d = def.match(/^([`\w]+)\s+(\w+(?:\s*\([^)]*\))?)\s*([\s\S]*)$/); if (!d) return syntax(def, 'Write the name and the type of the new column, for example ADD Email VARCHAR(30).');
      const col = { name: bare(d[1]), type: d[2], nn: false, def: null }; let rest = d[3], f, place = x.cols.length; if (has(col.name)) return { error: "Duplicate column name '" + col.name + "'." };
      while (rest) {
        if ((f = rest.match(/^not\s+null\b/i))) col.nn = true; else if ((f = rest.match(/^null\b/i))); else if ((f = rest.match(/^default\s+('(?:[^']|'')*'|-?[\d.]+|\w+)/i))) col.def = f[1]; else if ((f = rest.match(/^unique(?:\s+key)?\b/i))) x.uniq.push([col.name]);
        else if ((f = rest.match(/^primary\s+key\b/i))) { if (x.pk.length) return { error: 'Multiple primary key defined. Drop the present primary key first.' }; x.pk = [col.name]; } else if ((f = rest.match(/^check\s*\([\s\S]*\)/i))); else if ((f = rest.match(/^first$/i))) place = 0;
        else if ((f = rest.match(/^after\s+([`\w]+)$/i))) { if (!has(bare(f[1]))) return { error: "Unknown column '" + bare(f[1]) + "'." }; place = x.cols.indexOf(has(bare(f[1]))) + 1; } else return syntax(rest);
        rest = rest.slice(f[0].length).trim();
      }
      x.cols.splice(place, 0, col); return null;
    };
    for (const p of commas(text)) {
      let bad = null;
      if (/^(modify|change)\b/i.test(p)) return { error: 'MODIFY and CHANGE work in MySQL but not on this practice page.' };
      else if ((r = p.match(/^add\s+(?:constraint\s+(?:\w+\s+)?)?primary\s+key\s*\(([^)]+)\)$/i))) {
        const keys = r[1].split(',').map(bare); if (x.pk.length) return { error: 'Multiple primary key defined. Drop the present primary key first.' };
        for (const k of keys) if (!has(k)) return { error: "Key column '" + k + "' doesn't exist in the table." };
        const list = keys.map(k => '"' + has(k).name + '"');
        if (keys.every(k => old.some(o => same(o, k)))) {
          if (rows(db, 'SELECT 1 FROM "' + t + '" GROUP BY ' + list.join(',') + ' HAVING COUNT(*)>1 LIMIT 1').length) return { error: 'Duplicate values found, so this column cannot be the primary key.' };
          if (rows(db, 'SELECT 1 FROM "' + t + '" WHERE ' + list.map(k => k + ' IS NULL').join(' OR ') + ' LIMIT 1').length) return { error: 'The column has NULL values, so it cannot be the primary key.' };
        }
        x.pk = keys.map(k => has(k).name);
      } else if (/^drop\s+primary\s+key$/i.test(p)) { if (!x.pk.length) return { error: "Can't DROP 'PRIMARY'. The table has no primary key." }; x.pk = []; }
      else if ((r = p.match(/^add\s+(?:constraint\s+(?:\w+\s+)?)?foreign\s+key\s*\(\s*([`\w]+)\s*\)\s*references\s+([`\w]+)\s*\(\s*([`\w]+)\s*\)((?:\s+on\s+(?:delete|update)\s+(?:cascade|restrict|no\s+action|set\s+null))*)$/i))) { if (!has(bare(r[1]))) return { error: "Key column '" + bare(r[1]) + "' doesn't exist in the table." }; x.fks.push({ from: bare(r[1]), table: bare(r[2]), to: bare(r[3]), rule: r[4], fresh: true }); }
      else if ((r = p.match(/^add\s+(?:constraint\s+(?:\w+\s+)?)?unique(?:\s+(?:key|index))?\s*(?:\w+\s*)?\(([^)]+)\)$/i))) { const keys = r[1].split(',').map(bare); for (const k of keys) if (!has(k)) return { error: "Key column '" + k + "' doesn't exist in the table." }; x.uniq.push(keys); }
      else if (/^drop\s+(foreign\s+key|index|constraint)\b/i.test(p)) return { error: 'This command is not available on the practice page.' };
      else if ((r = p.match(/^drop\s+(?:column\s+)?([`\w]+)$/i))) {
        const col = has(bare(r[1])); if (!col) return { error: "Can't DROP '" + bare(r[1]) + "'. Check that this column exists." }; if (x.cols.length === 1) return { error: "You can't delete all columns with ALTER TABLE. Use DROP TABLE." };
        x.cols.splice(x.cols.indexOf(col), 1); x.pk = x.pk.filter(k => k !== col.name); x.uniq = x.uniq.filter(u => !u.some(k => same(k, col.name))); x.fks = x.fks.filter(f => !same(f.from, col.name));
      } else if ((r = p.match(/^add\s+(?:column\s+)?\(([\s\S]+)\)$/i))) { for (const d of commas(r[1])) if ((bad = add(d))) return bad; }
      else if ((r = p.match(/^add\s+(?:column\s+)?([\s\S]+)$/i))) { if ((bad = add(r[1]))) return bad; }
      else return syntax(p);
    }
    const fill = c => /int|dec|num|float|double|real|bool/i.test(c.type) ? '0' : "''", name = n => '"' + n + '"', auto = x.pk.length === 1 && x.cols.find(c => c.name === x.pk[0] && /^integer$/i.test(c.type));
    const defs = x.cols.map(c => name(c.name) + ' ' + c.type + (/char|text/i.test(c.type) ? ' COLLATE NOCASE' : '') + (c.nn && c !== auto ? ' NOT NULL' : '') + (c.def != null ? ' DEFAULT ' + c.def : ''));
    if (x.pk.length) defs.push('PRIMARY KEY (' + x.pk.map(name).join(',') + ')'); x.uniq.forEach(u => defs.push('UNIQUE (' + u.map(name).join(',') + ')')); x.fks.forEach(f => defs.push('FOREIGN KEY (' + name(f.from) + ') REFERENCES ' + name(f.table) + (f.to ? '(' + name(f.to) + ')' : '') + f.rule));
    db.run('CREATE TABLE "__new" (' + defs.join(',') + ')'); const kept = x.cols.filter(c => old.includes(c.name)), fresh = x.cols.filter(c => !old.includes(c.name) && c.nn && c.def == null);
    db.run('INSERT INTO "__new" (' + kept.concat(fresh).map(c => name(c.name)).join(',') + ') SELECT ' + kept.map(c => name(c.name)).concat(fresh.map(fill)).join(',') + ' FROM "' + t + '"');
    db.run('DROP TABLE "' + t + '"'); db.run('ALTER TABLE "__new" RENAME TO "' + t + '"'); return null;
  }
  /* What SQLite accepts and MySQL refuses in a SELECT, UPDATE or DELETE. */
  const GROUPED = /\b(?:count|sum|avg|max|min)\s*\(/i;
  function refused(text, db) {
    const m = mask(text); let r;
    if (/'/.test(m.replace(/'·*'/g, ''))) return { error: 'You have an error in your SQL syntax. A quote is opened but not closed. Every text needs two quotes.' };
    if (/[\u2018\u2019\u201c\u201d]/.test(m)) return { error: 'You have an error in your SQL syntax. A quote mark was copied from a document. Type it again on your keyboard.' };
    if (/^\s*select\b/i.test(m) && !/\bfrom\b/i.test(m) && rows(db, 'SELECT name FROM sqlite_master WHERE type=\'table\'').some(t => new RegExp('(^|[^\\w])' + t[0] + '($|[^\\w])', 'i').test(m))) return syntax(text, 'The word FROM is missing.');
    if (/==/.test(m)) return syntax('==', 'Use one = to compare.');
    if ((r = m.match(/\bin\s+(?!\()\S+/i)) && !/^\s*insert/i.test(m)) return syntax(text.slice(r.index, r.index + r[0].length), "IN needs brackets: IN ('Kolkata', 'Pune').");
    if ((r = m.match(/\b(group|order)\s+(?!by\b)\w+/i))) return syntax(r[0], 'Write ' + r[1].toUpperCase() + ' BY.');
    if ((r = m.match(/\bis\s+(?:not\s+)?(?!null\b|not\b|true\b|false\b|unknown\b)\S+/i))) return syntax(text.slice(r.index, r.index + r[0].length), 'IS is only for NULL. Use = or <> for other values.');
    if ((r = m.match(/\b(count|sum|avg|max|min)\s+\(/i))) return syntax(r[0], 'Write no space before the bracket: ' + r[1].toUpperCase() + '(...).');
    if ((r = m.match(/(\w+)\s+(not\s+null|isnull|notnull)\b/i)) && !/^(insert|update)/i.test(m.trim()) && !/^is$/i.test(r[1])) return syntax(r[2], 'Write IS NULL or IS NOT NULL.');
    if (!/^\s*select\b/i.test(m) || (m.match(/\bselect\b/gi) || []).length > 1) return null;
    const order = [/\bwhere\b/i, /\bgroup\s+by\b/i, /\bhaving\b/i, /\border\s+by\b/i, /\blimit\b/i].map(x => m.search(x)).filter(x => x >= 0), late = order.findIndex((x, i) => i && x < order[i - 1]);
    if (late > 0) return syntax(text.slice(order[late - 1]), 'The order of the parts is: WHERE, GROUP BY, HAVING, ORDER BY.');
    const cut = m.match(/^\s*select\s+(?:distinct\s+|all\s+)?([\s\S]+?)\s+from\s+([\s\S]+?)(?:\s+where\s+([\s\S]+?))?(?:\s+group\s+by\s+([\s\S]+?))?(?:\s+having\s+([\s\S]+?))?(?:\s+order\s+by\s+[\s\S]+?)?(?:\s+limit\s+[\s\S]+)?$/i); if (!cut) return null;
    const [, list, from, where, group, having] = cut, used = tables(db).filter(t => new RegExp('(^|[^\\w])' + t + '($|[^\\w])', 'i').test(from)), cols = new Map();
    used.forEach(t => rows(db, 'PRAGMA table_info(' + q(t) + ')').forEach(c => { const n = c[1].toLowerCase(); cols.set(n, { name: c[1], pk: !!c[5] && rows(db, 'SELECT count(*) FROM pragma_table_info(' + q(t) + ') WHERE pk>0')[0][0] === 1 || !!(cols.get(n) || {}).pk }); }));
    if (!cols.size) return null;
    const plain = s => s.replace(/\b(?:count|sum|avg|max|min)\s*\((?:[^()]|\([^()]*\))*\)/gi, ' ').replace(/'[^']*'/g, ' '), last = s => s.trim().replace(/`/g, '').split('.').pop().toLowerCase(), names = s => (plain(s).replace(/`/g, '').match(/[A-Za-z_]\w*(?:\.\w+)?(?!\w|\s*\(|\.)/g) || []).map(last).filter(n => cols.has(n));
    const items = commas(list), alias = items.map(i => { const a = i.match(/\s+as\s+[`']?(\w+)[`']?$/i) || i.match(/[\w)`']\s+[`']?(\w+)[`']?$/); return a ? a[1].toLowerCase() : ''; }), value = items.map((i, n) => alias[n] ? i.replace(/(?:\s+as)?\s+[`']?\w+[`']?$/i, '') : i);
    if (where) { const a = alias.find(a => a && !cols.has(a) && new RegExp('(^|[^\\w.])' + a + '($|[^\\w(])', 'i').test(where.replace(/'[^']*'/g, ' '))); if (a) return { error: "Unknown column '" + a + "' in WHERE. A new name from the SELECT list cannot be used in WHERE. Write the calculation again." }; }
    const by = group ? commas(group).map(g => /^\d+$/.test(g) ? last(value[g - 1] || '') : alias.includes(last(g)) && !cols.has(last(g)) ? last(value[alias.indexOf(last(g))]) : last(g)) : [];
    if (having) { const n = names(having).find(n => !by.includes(n) && !alias.includes(n) && !value.some(v => last(v) === n)); if (n) return { error: "Unknown column '" + cols.get(n).name + "' in HAVING. HAVING can use the columns of GROUP BY and functions such as COUNT(*). Test other columns with WHERE." }; }
    if (!group && !GROUPED.test(list) && !(having && GROUPED.test(having))) return null;
    if (by.some(n => cols.has(n) && cols.get(n).pk)) return null; // one row for each key: every other column has one value
    const fixed = n => where && !/\bor\b/i.test(where) && new RegExp('(^|[^\\w])' + n + "\\s*=\\s*['\\d]", 'i').test(where); let alone = null;
    value.forEach(v => { if (alone) return; if (/^(\w+\.)?\*$/.test(v.trim())) alone = '*'; else { const n = names(v).find(n => !by.includes(n) && !fixed(n)); if (n && !by.includes(last(v))) alone = cols.get(n).name; } });
    if (alone) return { error: group ? "'" + alone + "' is not in GROUP BY. A group has many rows, so MySQL does not know which value of " + (alone === '*' ? 'the columns' : alone) + ' to show.' : "'" + alone + "' cannot stand beside COUNT, SUM, AVG, MAX or MIN without GROUP BY. MySQL does not know which " + (alone === '*' ? 'row' : alone) + ' to show.' };
    return null;
  }
  /* CREATE TABLE: INTEGER is the same as INT, and AUTO_INCREMENT numbers the rows. */
  function create(s) {
    const open = mask(s).indexOf('('), end = mask(s).lastIndexOf(')'); if (open < 0 || end < open) return s;
    return s.slice(0, open + 1) + commas(s.slice(open + 1, end)).map(d => /\bauto_increment\b/i.test(mask(d)) ? d.replace(/\bauto_increment\b/i, ' ').replace(/\bnot\s+null\b/i, ' ').replace(/\b(?:tiny|small|medium|big)?int(?:eger)?\b(?:\s*\(\d+\))?/i, 'INTEGER') : outsideQuotes(d, p => p.replace(/\binteger\b/gi, 'INT'))).join(', ') + s.slice(end);
  }
  function outsideQuotes(sql, fn) { return sql.split(/('(?:[^']|'')*'|"(?:[^"]|"")*")/).map((p, i) => i % 2 ? p : fn(p)).join(''); }
  function translate(stmt, db) {
    const s = single(stmt.trim().replace(/;+$/, '')); let m;
    if (/^show\s+databases$/i.test(s)) return { table: { columns: ['Database'], rows: [['school']] } };
    if (/^show\s+tables$/i.test(s)) return { table: { columns: ['Tables_in_school'], rows: tables(db).map(t => [t]) } };
    if ((m = s.match(/^(?:desc|describe|show\s+columns\s+from)\s+([`"\w]+)$/i))) return describe(db, m[1]);
    if ((m = s.match(/^create\s+database\s+(?:if\s+not\s+exists\s+)?([`"\w]+)$/i))) return { message: 'Query OK. (This practice page always works in one database, school.)' };
    if ((m = s.match(/^use\s+([`"\w]+)$/i))) return { message: 'Database changed' };
    if ((m = s.match(/^drop\s+database\s+(?:if\s+exists\s+)?([`"\w]+)$/i))) return { message: 'Query OK. (The practice database is kept so that you can go on working. Use Reset tables to start again.)' };
    if (/^(commit|rollback)$/i.test(s)) return { message: 'Query OK. (Here every command is saved at once, as in the MySQL window.)' };
    if (/^(start\s+transaction|begin|savepoint\b[\s\S]*)$/i.test(s)) return { error: 'This command is not available on the practice page.' };
    if ((m = s.match(/^alter\s+table\s+([`"\w]+)\s+(?!rename\b)([\s\S]+)$/i))) { const t = find(db, m[1]); return t ? { alter: t, text: m[2] } : { error: "Table '" + bare(m[1]) + "' doesn't exist." }; }
    if (/^(grant|revoke|create\s+user|set\s+)/i.test(s)) return { error: 'This command is not available on the practice page.' };
    if (/^create\s+table/i.test(s)) return { sql: outsideQuotes(create(s), p => p.replace(/\b(varchar|char)\s*\(\s*(\d+)\s*\)/gi, '$1($2) COLLATE NOCASE')) };
    if (/^(select|update|delete|insert)/i.test(s) && (m = refused(s, db))) return m;
    if (/^insert\b/i.test(s)) return { sql: s.replace(/^insert\s+(?!into\b|ignore\b)/i, 'INSERT INTO ').replace(/^(insert\s+into\s+[`\w]+\s*(?:\([^)]*\))?\s*)value(?=\s*\()/i, '$1VALUES') };
    return { sql: outsideQuotes(s, p => p.replace(/\bcurdate\s*\(\s*\)/gi, "date('now')").replace(/\/\s*(?=[\w(])/g, '*1.0/').replace(/&&/g, ' AND ').replace(/\|\|/g, ' OR ')) };
  }
  function explain(message) {
    const m = String(message); let r;
    if ((r = m.match(/no such table: (\S+)/))) return "Table '" + r[1] + "' doesn't exist. Use SHOW TABLES; to see the table names.";
    if ((r = m.match(/no such column: (\S+)/))) return "Unknown column '" + r[1] + "'. Check the spelling with DESCRIBE, and put text values in quotes.";
    if ((r = m.match(/near "([^"]*)": syntax error/))) return "You have an error in your SQL syntax near '" + r[1] + "'.";
    if ((r = m.match(/unrecognized token: "([\s\S]*)"/))) return "You have an error in your SQL syntax near '" + r[1] + "'. Put text in quotes.";
    if ((r = m.match(/no such function: (\S+)/))) return 'The function ' + r[1] + ' is not available on this practice page.';
    if (/incomplete input/.test(m)) return 'The command is not complete. Check for a missing bracket, quote or value.';
    if ((r = m.match(/UNIQUE constraint failed: (\S+)/))) return 'Duplicate entry. ' + r[1].split('.').pop() + ' must have a different value in every row.';
    if ((r = m.match(/NOT NULL constraint failed: (\S+)/))) return "Column '" + r[1].split('.').pop() + "' cannot be null.";
    if (/table \S+ has \d+ columns but/.test(m)) return "Column count doesn't match value count.";
    if ((r = m.match(/ambiguous column name: (\S+)/))) return "Column '" + r[1] + "' is ambiguous. Write the table name before it, for example TABLE." + r[1] + '.';
    if (/HAVING clause on a non-aggregate/.test(m)) return 'On this practice page HAVING works only with GROUP BY or a function such as COUNT(*). Use WHERE here.';
    if (/misuse of aggregate/.test(m)) return 'Invalid use of group function. Use HAVING, not WHERE, to test MAX, MIN, SUM, AVG or COUNT.';
    if ((r = m.match(/table (\S+) already exists/))) return "Table '" + r[1] + "' already exists.";
    return m;
  }
  /* SQLite takes any value in any column. MySQL does not, and the answers on this site say so. After a change, look at the
     changed table: round and shorten what MySQL rounds, and refuse what MySQL refuses. */
  const TYPES = /^(?:(?:tinyint|smallint|mediumint|int|integer|bigint|year|bit|float|double(?: precision)?|real|decimal|dec|numeric|fixed|bool|boolean|time|datetime|timestamp)(?: *\([\d, ]+\))?(?: unsigned| signed| zerofill)*|(?:char|character|binary)(?: *\( *\d+ *\))?|(?:varchar|varbinary|character varying) *\( *\d+ *\)|date|json|(?:tiny|medium|long)?(?:text|blob)|(?:enum|set) *\([\s\S]*\))$/i;
  function types(db, t) {
    for (const c of rows(db, 'PRAGMA table_info(' + q(t) + ')')) {
      const type = String(c[2]).trim(); if (TYPES.test(type)) continue;
      if (/^varchar$/i.test(type)) throw Error('You have an error in your SQL syntax: VARCHAR needs a length, for example VARCHAR(30).');
      const first = type.match(/^\w+(?: *\([^)]*\))?/), rest = first ? type.slice(first[0].length).trim() : '';
      throw Error('You have an error in your SQL syntax: ' + (!type ? "column '" + c[1] + "' has no data type." : rest && TYPES.test(first[0]) ? "near '" + rest + "' after the column '" + c[1] + "'. Check the spelling and the commas." : "'" + type + "' is not a data type of MySQL."));
    }
    for (const f of rows(db, 'PRAGMA foreign_key_list(' + q(t) + ')')) {
      const other = find(db, f[2]); if (!other) throw Error("Failed to open the referenced table '" + f[2] + "'. Create that table first.");
      const x = look(db, other), key = (f[4] || x.pk[0] || '').toLowerCase(); if (!(x.pk.length && x.pk[0].toLowerCase() === key) && !x.uniq.some(u => u[0].toLowerCase() === key)) throw Error("The column '" + (f[4] || '') + "' of " + other + ' must be a primary key or unique before a foreign key can use it.');
    }
  }
  function values(db, t) {
    const name = '"' + t + '"', bad = (text, c, v) => { throw Error(text.replace('%v', v).replace('%c', c)); };
    for (const c of rows(db, 'PRAGMA table_info(' + q(t) + ')')) {
      if (c[5] && rows(db, 'SELECT 1 FROM ' + name + ' WHERE "' + c[1] + '" IS NULL LIMIT 1').length) throw Error("Column '" + c[1] + "' cannot be null. It is the primary key, so every row needs a value.");
      const col = '"' + c[1] + '"', type = String(c[2]).toLowerCase(), size = (type.match(/\((\d+)(?:\s*,\s*(\d+))?/) || []);
      if (/int|bool|decimal|dec|numeric|float|double|real/.test(type)) {
        const whole = /int|bool/.test(type), word = rows(db, 'SELECT ' + col + ' FROM ' + name + ' WHERE typeof(' + col + ")='text' LIMIT 1");
        if (word.length) bad('Incorrect ' + (whole ? 'integer' : /dec|num/.test(type) ? 'decimal' : 'double') + " value: '%v' for column '%c'.", c[1], word[0][0]);
        if (whole) db.run('UPDATE ' + name + ' SET ' + col + '=CAST(ROUND(' + col + ') AS INTEGER) WHERE typeof(' + col + ")='real'");
        else if (size[2]) db.run('UPDATE ' + name + ' SET ' + col + '=ROUND(' + col + ',' + size[2] + ') WHERE ' + col + '<>ROUND(' + col + ',' + size[2] + ')');
      } else if (/char/.test(type)) {
        const long = rows(db, 'SELECT ' + col + ' FROM ' + name + ' WHERE length(' + col + ')>' + (size[1] || 1) + ' LIMIT 1');
        if (long.length) bad("Data too long for column '%c'. It takes " + (size[1] || 1) + ' character' + (size[1] > 1 ? 's' : '') + ", but '%v' has " + String(long[0][0]).length + '.', c[1], long[0][0]);
      } else if (type === 'date') {
        for (const [id, v] of rows(db, 'SELECT rowid,' + col + ' FROM ' + name + ' WHERE ' + col + ' IS NOT NULL AND date(' + col + ') IS NOT ' + col)) {
          const p = String(v).match(/^(\d{4})(?:[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[ T][\d:.]+)?|(\d\d)(\d\d))$/), day = p && [p[1], (p[2] || p[4]).padStart(2, '0'), (p[3] || p[5]).padStart(2, '0')].join('-');
          if (!day || rows(db, 'SELECT date(' + q(day) + ')')[0][0] !== day) bad("Incorrect date value: '%v' for column '%c'. Write a date as 'YYYY-MM-DD'.", c[1], v);
          db.run('UPDATE ' + name + ' SET ' + col + '=' + q(day) + ' WHERE rowid=' + id);
        }
      }
    }
  }
  /* Runs one MySQL command. Gives {table}, {message}, {error} or {changed: rows}. A refused command changes nothing. */
  function run(db, stmt, params) {
    let safe = false;
    try {
      const t = translate(stmt, db); if (!t.sql && !t.alter) return t;
      const m = stmt.match(/^\s*(?:(insert|replace)\s+(?:ignore\s+)?(?:into\s+)?|(update)\s+|(create)\s+table\s+(?:if\s+not\s+exists\s+)?|(alter)\s+table\s+)([`"\w]+)/i), word = stmt.trim().split(/\s+/)[0].toUpperCase();
      const all = name => rows(db, 'SELECT * FROM "' + name + '"').map(r => JSON.stringify(r)), before = m && m[2] && find(db, m[5]) ? all(find(db, m[5])) : null;
      if (t.alter) db.run('PRAGMA foreign_keys=OFF');
      if (m) { db.run('SAVEPOINT sh_check'); safe = true; }
      if (t.alter) { const bad = alter(db, t.alter, t.text); if (bad) throw Error(bad.error); types(db, t.alter); values(db, t.alter); if (rows(db, 'PRAGMA foreign_key_check(' + q(t.alter) + ')').length) throw Error('FOREIGN KEY constraint failed'); db.run('RELEASE sh_check'); safe = false; return { changed: 0 }; }
      const st = db.prepare(t.sql); let columns = null; const list = []; const names = () => st.getColumnNames().map(n => n.replace(/\*1\.0\//g, '/').replace(/^'([^']*)'$/, '$1'));
      try { if (params) st.bind(params); while (st.step()) { columns = columns || names(); list.push(st.get()); } if (!columns && /^(SELECT|WITH)$/.test(word)) columns = names(); } finally { st.free(); }
      let changed = /^(INSERT|UPDATE|DELETE|REPLACE)$/.test(word) ? db.getRowsModified() : 0;
      if (m) {
        const name = find(db, m[5]);
        if (name && (m[3] || m[4]) && !/\bselect\b/i.test(stmt)) types(db, name);
        if (name) values(db, name);
        // MySQL counts only the rows that are different after an UPDATE.
        if (before) { const old = new Map(); before.forEach(r => old.set(r, (old.get(r) || 0) + 1)); changed = all(name).filter(r => { const n = old.get(r) || 0; if (n) old.set(r, n - 1); return !n; }).length; }
        db.run('RELEASE sh_check'); safe = false;
      }
      // SELECT * with NATURAL JOIN or USING shows the common columns first.
      const join = columns && stmt.match(/^\s*select\s+\*\s+from\s+([`\w]+)(?:\s+natural\s+(?:inner\s+)?join\s+([`\w]+)|\s+(?:inner\s+)?join\s+[`\w]+\s+using\s*\(([^)]+)\))/i);
      if (join && find(db, join[1])) {
        const low = n => look(db, find(db, n)).cols.map(c => c.name.toLowerCase()), both = join[3] ? join[3].split(',').map(n => bare(n).toLowerCase()) : find(db, join[2]) ? low(join[1]).filter(n => low(join[2]).includes(n)) : [], first = n => both.includes(n.toLowerCase());
        const order = columns.map((n, i) => i).sort((a, b) => first(columns[b]) - first(columns[a]) || a - b); columns = order.map(i => columns[i]); list.forEach((r, k) => { list[k] = order.map(i => r[i]); });
      }
      return columns ? { table: { columns, rows: list } } : { changed };
    } catch (e) { const word = stmt.trim().split(/\s+/)[0].toUpperCase(); if (/FOREIGN KEY constraint failed/.test(e.message)) e = Error(word === 'DROP' ? 'Cannot drop this table: a foreign key of another table needs it.' : word === 'DELETE' ? 'Cannot delete a parent row: a foreign key constraint fails. Another table still uses this value.' : word === 'UPDATE' ? 'Cannot change this row: a foreign key constraint fails.' : 'Cannot add a child row: a foreign key constraint fails. The value must exist in the other table first.');
      if (safe) { try { db.run('ROLLBACK TO sh_check'); db.run('RELEASE sh_check'); } catch (_) { /* nothing to undo */ } } return { error: explain(e.message) }; } finally { if (/^\s*alter\b/i.test(stmt)) db.run('PRAGMA foreign_keys=ON'); }
  }
  /* The kind of number in each column of a SELECT, as the connector gives it: 'float', the digits after the point for Decimal, or null. */
  function kinds(db, stmt, columns) {
    const text = single(stmt.trim().replace(/;+$/, '')), m = mask(text), cut = m.match(/^\s*select\s+(?:distinct\s+)?([\s\S]+?)\s+from\s+([\s\S]+)$/i); if (!cut) return null;
    const type = new Map(); tables(db).filter(t => new RegExp('(^|[^\\w])' + t + '($|[^\\w])', 'i').test(cut[2])).forEach(t => rows(db, 'PRAGMA table_info(' + q(t) + ')').forEach(c => { const n = c[1].toLowerCase(), k = String(c[2]).toLowerCase(), d = k.match(/^(?:dec|decimal|numeric|fixed)\s*(?:\(\s*\d+\s*(?:,\s*(\d+)\s*)?\))?$/); if (!type.has(n)) type.set(n, d ? +(d[1] || 0) : /float|double|real/.test(k) ? 'float' : /int/.test(k) ? 'int' : null); }));
    /* + and - keep the longer part after the point, * adds both, / gives four digits more */
    function scale(s) {
      const w = s.match(/\d+\.\d+|\d+|[A-Za-z_][\w.]*|[-+*\/()]/g) || []; let i = 0, whole = true, bad = w.join('') !== s.replace(/[\s`]/g, '');
      const one = () => { const x = w[i++]; if (x === '(') { const v = sum(); if (w[i++] !== ')') bad = true; return v; } if (x === '-') return one(); if (/^\d/.test(x || '')) { const d = (x.split('.')[1] || '').length; if (d) whole = false; return d; } const k = type.get(String(x).split('.').pop().toLowerCase()); if (k == null) { bad = true; return 0; } if (k === 'float') return NaN; if (k !== 'int') whole = false; return k === 'int' ? 0 : k; };
      const product = () => { let v = one(); while (w[i] === '*' || w[i] === '/') { if (w[i++] === '*') v += one(); else { const r = one(); v += 4 + r * 0; whole = false; } } return v; };
      const sum = () => { let v = product(); while (w[i] === '+' || w[i] === '-') { i++; const r = product(); v = isNaN(v + r) ? NaN : Math.max(v, r); } return v; };
      const v = sum(); if (bad || i !== w.length) return null; return isNaN(v) ? 'float' : whole ? 'int' : v;
    }
    const items = commas(cut[1]).map(x => x.replace(/\s+as\s+[`']?[\w·]+[`']?$/i, '').replace(/([\w)`])\s+[`']?[\w·]+[`']?$/, '$1').trim()), star = items.some(x => /\*$/.test(x));
    return columns.map((c, n) => {
      const x = star ? c : items[n] || c, f = x.match(/^(sum|avg|max|min)\s*\(\s*(?:distinct\s+)?([\s\S]+)\)$/i); let k = scale(f ? f[2] : x); if (k === null) return null;
      if (f && /sum|avg/i.test(f[1]) && k !== 'float') k = (k === 'int' ? 0 : k) + (/avg/i.test(f[1]) ? 4 : 0);
      return k === 'int' ? null : k;
    });
  }
  /* Foreign keys are checked after the practice tables are filled. */
  const open = db => { db.run('PRAGMA foreign_keys=ON'); return db; };
  root.SHSqlShim = { split, translate, explain, tables, run, open, kinds };
})(typeof self !== 'undefined' ? self : globalThis);
