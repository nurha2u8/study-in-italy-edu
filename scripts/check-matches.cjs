const shariar = require('./abroadwithshariar_data.json');
const calls = require('../src/data/calls.json');
const unis = require('../src/data/universities.json');

console.log(`Shariar count: ${shariar.length}`);
console.log(`Calls.json count: ${calls.length}`);

// Check how many Shariar universities match our universities by name
const uniByName = new Map();
const uniBySlug = new Map();
unis.forEach(u => {
  uniByName.set(u.name.toLowerCase().trim(), u);
  uniBySlug.set(u.slug.toLowerCase().trim(), u);
});

let matched = 0;
let unmatched = 0;

shariar.forEach((s, idx) => {
  const sName = s.university.toLowerCase().replace(/\s*\/\/.*$/, '').replace(/\s*\(.*\)$/, '').trim();
  // Find in unis
  let foundUni = null;
  for (const u of unis) {
    const uName = u.name.toLowerCase();
    if (uName === sName || uName.includes(sName) || sName.includes(uName)) {
      foundUni = u;
      break;
    }
  }
  // Also custom alias matching
  if (!foundUni) {
    if (sName.includes('ca\' foscari')) foundUni = uniBySlug.get('venice-ca-foscari') || uniBySlug.get('ca-foscari') || uniBySlug.get('venice');
    if (sName.includes('marche polytechnic')) foundUni = uniBySlug.get('univpm') || uniBySlug.get('ancona');
    if (sName.includes('politecnico di milano')) foundUni = uniBySlug.get('polimi');
    if (sName.includes('politecnico di torino')) foundUni = uniBySlug.get('polito');
    if (sName.includes('bari aldo moro')) foundUni = uniBySlug.get('uniba') || uniBySlug.get('bari');
    if (sName.includes('polytechnic university of bari')) foundUni = uniBySlug.get('poliba');
    if (sName.includes('roma tre')) foundUni = uniBySlug.get('roma-tre');
    if (sName.includes('sapienza')) foundUni = uniBySlug.get('sapienza');
    if (sName.includes('tor vergata')) foundUni = uniBySlug.get('tor-vergata');
    if (sName.includes('torino')) foundUni = uniBySlug.get('turin') || uniBySlug.get('unito');
    if (sName.includes('bologna')) foundUni = uniBySlug.get('bologna');
  }

  if (foundUni) {
    matched++;
  } else {
    unmatched++;
    console.log(`Unmatched Shariar uni #${s.num}: "${s.university}" (cleaned: "${sName}")`);
  }
});

console.log(`Matched: ${matched}, Unmatched: ${unmatched}`);
