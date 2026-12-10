const fs = require('fs');
const shariar = require('./abroadwithshariar_data.json');
const unis = require('../src/data/universities.json');

const uniMap = new Map();
unis.forEach(u => {
  uniMap.set(u.slug, u);
  uniMap.set(u.name.toLowerCase(), u);
});

// Month map for parsing strings like '17-Dec-2025'
const MONTHS = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

function parseDateStrToIso(str) {
  if (!str || str.includes('mdash') || str === '-' || str.trim() === '') return null;
  const parts = str.trim().split('-');
  if (parts.length === 3) {
    const d = parts[0].padStart(2, '0');
    const m = MONTHS[parts[1].toLowerCase()] || '01';
    const y = parts[2];
    return `${y}-${m}-${d}`;
  }
  return null;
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

const calls = shariar.map((s) => {
  const normName = s.university.toLowerCase()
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

  let cleanUniName = s.university
    .replace(/&#038;/g, '&')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, '-')
    .trim();

  let feeStr = s.fee;
  if (feeStr === '00' || feeStr === '0' || !feeStr || feeStr.includes('mdash')) {
    feeStr = 'No fee';
  }

  let certStr = s.certificate
    .replace(/&#038;/g, '&')
    .replace(/&amp;/g, '&')
    .trim();

  let applyUrl = s.applyLink;
  if (!applyUrl || applyUrl.includes('mdash')) {
    applyUrl = 'https://www.universitaly.it/';
  }

  let tutUrl = s.tutorialLink;
  if (!tutUrl || tutUrl.includes('mdash')) {
    tutUrl = null;
  }

  const openIso = parseDateStrToIso(s.openDate);
  const closeIso = parseDateStrToIso(s.deadline);

  const cleanOpenStr = s.openDate && !s.openDate.includes('mdash') ? s.openDate.trim() : 'TBA';
  const cleanCloseStr = s.deadline && !s.deadline.includes('mdash') ? s.deadline.trim() : 'TBA';

  let level = "Bachelor & Master";
  if (normName.includes("(bachelor)")) level = "Bachelor";
  if (normName.includes("(engineering)") || normName.includes("(architecture")) level = "Master & Bachelor";

  return {
    id: `call-aws-${s.num}`,
    num: parseInt(s.num, 10),
    university_name: cleanUniName,
    university_slug: slug,
    call_name: s.call.replace(/&#038;/g, '&'),
    level,
    open_date: openIso,
    close_date: closeIso,
    open_date_str: cleanOpenStr,
    deadline_str: cleanCloseStr,
    fee: feeStr,
    certificate: certStr,
    portal_url: applyUrl,
    tutorial_url: tutUrl,
    status: s.status, // "Open" or "Upcoming"
    notes: `${cleanUniName} (${s.call}). Fee: ${feeStr === 'No fee' ? 'Free (€0)' : '€' + feeStr}. Certificate: ${certStr}. Deadline: ${cleanCloseStr}.`,
    verified: true,
    source_url: applyUrl,
    checked_on: "2026-11-11"
  };
});

console.log(`Generated ${calls.length} calls!`);
console.log('Open calls count:', calls.filter(c => c.status === 'Open').length);
console.log('Upcoming calls count:', calls.filter(c => c.status === 'Upcoming').length);
fs.writeFileSync('C:/Users/Asus/Music/study-in-italy-guide/src/data/calls.json', JSON.stringify(calls, null, 2));
console.log('Updated src/data/calls.json successfully!');
