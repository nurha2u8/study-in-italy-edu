const fs = require('fs');

async function runShariarLogic() {
  const res = await fetch('https://abroadwithshariar.com/italian-university-list/', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  const html = await res.text();
  
  // Extract table rows
  const rows = [];
  const trMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const tr of trMatches) {
    const tds = [];
    const tdMatches = tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi);
    for (const td of tdMatches) {
      let content = td[1];
      const hrefMatch = content.match(/href=["']([^"']+)["']/i);
      const href = hrefMatch ? hrefMatch[1] : '';
      let text = content
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#8217;/g, "'")
        .replace(/&#8211;/g, '-')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      tds.push({ text, href });
    }
    if (tds.length >= 9) rows.push(tds);
  }

  function cl(v) {
    v = String(v || '').trim();
    return v === '—' || v === '-' ? '' : v;
  }

  var R = rows.map(function(r) {
    return [
      r[1].text.replace(/\s+/g, ' '),
      r[2].href,
      r[3].href,
      cl(r[4].text),
      cl(r[5].text),
      cl(r[6].text),
      cl(r[7].text),
      r[8].text.replace(/\s*Call$/i, '')
    ];
  });

  var MN = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function pd(x) {
    if (!x) return null;
    var a = x.split('-');
    if (a.length !== 3 || MN[a[1]] === undefined) return null;
    return new Date(+a[2], MN[a[1]], +a[0]);
  }
  function dd(a, b) {
    var x = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    var y = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((x - y) / 864e5);
  }

  var now = new Date();
  var G = {}, order = [];
  R.forEach(function(r) {
    var nm = r[0];
    var c = {
      uni: nm,
      a: r[1],
      t: r[2],
      fee: r[3],
      cert: r[4],
      o: pd(r[5]),
      d: pd(r[6]),
      o_str: r[5],
      d_str: r[6],
      call: r[7]
    };
    if (c.o ? dd(c.o, now) > 0 : false) {
      c.s = 'Upcoming';
      c.left = dd(c.o, now);
    } else if ((c.o ? c.d : false) ? dd(c.d, now) >= 0 : false) {
      c.s = 'Open';
      c.left = dd(c.d, now);
    } else {
      c.s = 'Closed';
    }
    if (!G[nm]) {
      G[nm] = { n: nm, calls: [] };
      order.push(nm);
    }
    G[nm].calls.push(c);
  });

  var A = order.map(function(nm, i) {
    var g = G[nm];
    var op = g.calls.filter(function(c) { return c.s === 'Open'; }).sort(function(a, b) { return a.d - b.d; })[0];
    var up = g.calls.filter(function(c) { return c.s === 'Upcoming'; }).sort(function(a, b) { return a.o - b.o; })[0];
    g.main = op || up || g.calls[g.calls.length - 1];
    g.s = op ? 'Open' : up ? 'Upcoming' : 'Closed';
    return g;
  });

  var cnt = { Open: 0, Upcoming: 0, Closed: 0 };
  A.forEach(function(g) { cnt[g.s]++; });
  
  console.log('Current System Date:', now.toISOString());
  console.log('=== SHARIAR REAL-TIME GROUPED UNIVERSITIES (App usum) ===');
  console.log('Total Universities:', A.length);
  console.log('University Status Summary:', cnt);

  console.log('\nUniversities showing OPEN in Shariar App:');
  A.filter(g => g.s === 'Open').forEach(g => {
    console.log(`- ${g.n} | Call: ${g.main.call} | Open: ${g.main.o_str} | Deadline: ${g.main.d_str} | Left: ${g.main.left} days`);
  });

  console.log('\n=== INDIVIDUAL INTAKE CALLS (Raw Table) ===');
  let callCounts = { Open: 0, Upcoming: 0, Closed: 0 };
  let openCalls = [];
  order.forEach(nm => {
    G[nm].calls.forEach(c => {
      callCounts[c.s]++;
      if (c.s === 'Open') openCalls.push(c);
    });
  });
  console.log('Calls Status Summary:', callCounts);
  console.log(`Open Calls (${openCalls.length}):`);
  openCalls.forEach(c => {
    console.log(`- ${c.uni} | Call: ${c.call} | Open: ${c.o_str} | Deadline: ${c.d_str} | Left: ${c.left} days`);
  });

  let upcomingCalls = [];
  order.forEach(nm => {
    G[nm].calls.forEach(c => {
      if (c.s === 'Upcoming') upcomingCalls.push(c);
    });
  });
  console.log(`\nUpcoming Calls (${upcomingCalls.length}):`);
  upcomingCalls.forEach(c => {
    console.log(`- ${c.uni} | Call: ${c.call} | Open: ${c.o_str} | Deadline: ${c.d_str} | Opens in: ${c.left} days`);
  });
}

runShariarLogic().catch(console.error);
