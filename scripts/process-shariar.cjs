const fs = require('fs');
const shariar = require('./abroadwithshariar_data.json');
const unis = require('../src/data/universities.json');

console.log('Mapping all 84 items...');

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

const processed = shariar.map((s, index) => {
  const normName = s.university.toLowerCase()
    .replace(/&#038;/g, '&')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, '-')
    .trim();

  let slug = slugMap[normName];
  if (!slug) {
    // Try fuzzy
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

  // Format fee
  let fee = s.fee;
  if (fee === '00' || fee === '0' || !fee || fee === '&mdash;') {
    fee = '0';
  }

  // Clean tutorial link
  let tutorial = s.tutorialLink;
  if (!tutorial || tutorial === '&mdash;' || tutorial === '-') {
    tutorial = null;
  }

  // Clean apply link
  let applyLink = s.applyLink;
  if (!applyLink || applyLink === '&mdash;' || applyLink === '-') {
    applyLink = 'https://www.universitaly.it/';
  }

  // Clean dates
  let openDate = s.openDate;
  if (!openDate || openDate === '&mdash;' || openDate === '-') {
    openDate = null;
  }

  let deadline = s.deadline;
  if (!deadline || deadline === '&mdash;' || deadline === '-') {
    deadline = null;
  }

  return {
    id: `shariar-${s.num}`,
    num: parseInt(s.num, 10),
    university_name: s.university.replace(/&#038;/g, '&').replace(/&#8217;/g, "'").replace(/&#8211;/g, '-'),
    university_slug: slug,
    call_name: s.call,
    level: "Bachelor & Master",
    fee: fee,
    certificate: s.certificate.replace(/&#038;/g, '&'),
    open_date_str: openDate,
    deadline_str: deadline,
    status: s.status, // "Open" or "Upcoming"
    apply_url: applyLink,
    tutorial_url: tutorial,
  };
});

console.log(`Processed ${processed.length} entries successfully!`);
console.log('Sample entry:', processed[0]);
fs.writeFileSync('C:/Users/Asus/Music/study-in-italy-guide/src/data/shariar-calls.json', JSON.stringify(processed, null, 2));
console.log('Written to src/data/shariar-calls.json');
