import fs from 'fs';

const unis = JSON.parse(fs.readFileSync('src/data/universities.json', 'utf8'));

function isClean(item) {
  if (!item || typeof item !== 'string') return false;
  const s = item.trim();
  if (s.length < 3) return false;
  const lower = s.toLowerCase();
  if (lower === 'pdf') return false;
  if (lower.startsWith('campus-')) return false;
  if (lower.includes('if you are a')) return false;
  if (lower.includes('read more about')) return false;
  if (lower.includes('students wishing to enrol')) return false;
  if (lower.includes('students holding a foreign')) return false;
  if (lower.includes("master's degree programmes taught in")) return false;
  return true;
}

let removedCount = 0;
for (const u of unis) {
  for (const field of ['masters', 'bachelors', 'phd']) {
    if (Array.isArray(u[field])) {
      const origLen = u[field].length;
      u[field] = u[field].filter(isClean);
      removedCount += (origLen - u[field].length);
    }
  }
}

fs.writeFileSync('src/data/universities.json', JSON.stringify(unis, null, 2), 'utf8');
console.log('Sanitization complete. Removed scraper noise entries:', removedCount);
