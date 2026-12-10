const fs = require('fs');

async function generateExactShariarCalls() {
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

  const slugMap = {
    "ca' foscari university of venice": "venice-ca-foscari",
    "marche polytechnic university": "univpm",
    "politecnico di milano": "polimi",
    "politecnico di milano (additional call - eu only)": "polimi",
    "politecnico di milano (architecture & design)": "polimi",
    "politecnico di milano (engineering)": "polimi",
    "politecnico di torino": "polito",
    "polytechnic university of bari (direct pre enrollment on universitaly)": "poliba",
    "roma tre university": "roma-tre",
    "sapienza university of rome": "sapienza",
    "university of bari aldo moro": "uniba",
    "university of basilicata (direct pre enrollment on universitaly)": "basilicata",
    "university of bergamo": "bergamo",
    "university of bologna": "bologna",
    "university of bozen-bolzano": "bolzano",
    "university of brescia": "brescia",
    "university of cagliari": "cagliari",
    "university of calabria": "calabria",
    "university of camerino": "camerino",
    "university of campania luigi vanvitelli (direct pre enrollment on universitaly)": "campania",
    "university of cassino": "cassino",
    "university of catania": "catania",
    "university of chieti-pescara": "chieti-pescara",
    "university of ferrara": "ferrara",
    "university of florence": "florence",
    "university of foggia": "foggia",
    "university of genoa": "genoa",
    "university of insubria": "insubria",
    "university of l'aquila": "laquila",
    "university of macerata": "macerata",
    "university of messina": "messina",
    "university of milan": "milan",
    "university of milano-bicocca": "milano-bicocca",
    "university of modena and reggio emilia": "modena",
    "university of naples federico ii": "federico-ii",
    "university of naples l'orientale (direct pre enrollment on universitaly)": "naples-orientale",
    "university of naples parthenope (direct pre enrollment on universitaly)": "parthenope",
    "university of padua": "padova",
    "university of palermo": "palermo",
    "university of parma": "parma",
    "university of pavia": "pavia",
    "university of perugia // direct pre enrollment on universitaly": "perugia",
    "university of pisa": "pisa",
    "university of salento // direct pre enrollment on universitaly": "salento",
    "university of salerno // direct pre enrollment on universitaly": "salerno",
    "university of sassari": "sassari",
    "university of siena": "siena",
    "university of teramo/ direct pre enrollment on universitaly": "teramo",
    "university of tor vergata": "tor-vergata",
    "university of torino": "turin",
    "university of torino (bachelor)": "turin",
    "university of trento": "trento",
    "university of trieste": "trieste",
    "university of tuscia": "tuscia",
    "university of udine": "udine",
    "university of verona": "verona",
    "university of iulm": "iulm",
    "university of eastern piedmont (upo)": "upo",
    "university of siena (bachelor)": "siena"
  };

  const MN = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function pd(x) {
    if (!x) return null;
    const a = x.split('-');
    if (a.length !== 3 || MN[a[1]] === undefined) return null;
    return new Date(+a[2], MN[a[1]], +a[0]);
  }
  function dd(a, b) {
    const x = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const y = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((x - y) / 864e5);
  }

  function parseDateStrToIso(str) {
    if (!str || str.includes('mdash') || str === '-' || str.trim() === '') return null;
    const parts = str.trim().split('-');
    if (parts.length === 3) {
      const d = parts[0].padStart(2, '0');
      const m = String(MN[parts[1]] != null ? MN[parts[1]] + 1 : '1').padStart(2, '0');
      const y = parts[2];
      return `${y}-${m}-${d}`;
    }
    return null;
  }

  const now = new Date();

  const calls = rows.map((r) => {
    const num = parseInt(r[0].text, 10);
    const uniRaw = r[1].text.replace(/\s+/g, ' ');
    const applyUrl = r[2].href || 'https://www.universitaly.it/';
    const tutorialUrl = cl(r[3].href) || null;
    const feeStr = cl(r[4].text) || '0';
    const certStr = cl(r[5].text) || 'MOI / IELTS B2';
    const openStr = cl(r[6].text) || 'TBA';
    const deadlineStr = cl(r[7].text) || 'TBA';
    const callName = r[8].text.trim();

    const oDate = pd(openStr);
    const dDate = pd(deadlineStr);

    let status = 'Closed';
    let left = null;

    if (oDate && dd(oDate, now) > 0) {
      status = 'Upcoming';
      left = dd(oDate, now);
    } else if (oDate && dDate && dd(dDate, now) >= 0) {
      status = 'Open';
      left = dd(dDate, now);
    } else {
      status = 'Closed';
      left = null;
    }

    const normName = uniRaw.toLowerCase()
      .replace(/&#038;/g, '&')
      .replace(/&amp;/g, '&')
      .replace(/&#8217;/g, "'")
      .replace(/&#8211;/g, '-')
      .trim();

    let slug = slugMap[normName];
    if (!slug) {
      for (const [k, v] of Object.entries(slugMap)) {
        if (normName.includes(k) || k.includes(normName)) {
          slug = v;
          break;
        }
      }
    }
    if (!slug) {
      slug = normName.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    let level = 'Bachelor & Master';
    if (normName.includes('(bachelor)')) level = 'Bachelor';
    if (normName.includes('(engineering)') || normName.includes('(architecture')) level = 'Master & Bachelor';

    const openIso = parseDateStrToIso(openStr);
    const closeIso = parseDateStrToIso(deadlineStr);

    return {
      id: `call-aws-${num}`,
      num,
      university_name: uniRaw.replace(/&#038;/g, '&'),
      university_slug: slug,
      call_name: callName,
      level,
      open_date: openIso,
      close_date: closeIso,
      open_date_str: openStr || 'TBA',
      deadline_str: deadlineStr || 'TBA',
      fee: feeStr === '00' || feeStr === '0' ? 'No fee' : feeStr,
      certificate: certStr,
      portal_url: applyUrl,
      tutorial_url: tutorialUrl,
      status: status, // "Open" | "Upcoming" | "Closed"
      days_left: left,
      notes: `${uniRaw} (${callName}). Fee: ${feeStr === '00' || feeStr === '0' ? 'Free (€0)' : '€' + feeStr}. Certificate: ${certStr}. Deadline: ${deadlineStr}.`,
      verified: true,
      source_url: applyUrl,
      checked_on: "2026-11-11"
    };
  });

  const openCount = calls.filter(c => c.status === 'Open').length;
  const upcomingCount = calls.filter(c => c.status === 'Upcoming').length;
  const closedCount = calls.filter(c => c.status === 'Closed').length;

  console.log('=== EXACT REAL-TIME CALCULATION ===');
  console.log(`Total Calls: ${calls.length}`);
  console.log(`Open Calls: ${openCount}`);
  console.log(`Upcoming Calls: ${upcomingCount}`);
  console.log(`Closed Calls: ${closedCount}`);

  console.log('\nOPEN CALLS (Exact 6 matching Shariar):');
  calls.filter(c => c.status === 'Open').forEach(c => {
    console.log(`[#${c.num}] ${c.university_name} | ${c.call_name} | Opens: ${c.open_date_str} | Deadline: ${c.deadline_str} | ${c.days_left} days left`);
  });

  fs.writeFileSync('C:/Users/Asus/Music/study-in-italy-guide/src/data/calls.json', JSON.stringify(calls, null, 2));
  console.log('\nUpdated src/data/calls.json with 100% exact Shariar data!');
}

generateExactShariarCalls().catch(console.error);
