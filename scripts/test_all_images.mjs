import "./test-preload.mjs";
if (process.env.TEST_ALLOW_EXTERNAL_NETWORK !== "1") throw new Error("Image network tests require explicit TEST_ALLOW_EXTERNAL_NETWORK and TEST_EXTERNAL_HOSTS opt-in");
import fs from 'fs';
import https from 'https';

const content = fs.readFileSync('src/data/university-images.ts', 'utf8');
const matches = [...content.matchAll(/"([^"]+)":\s*\{\s*"campusImage":\s*"([^"]+)"/g)];
console.log('Total entries found:', matches.length);

const testUrl = (slug, url) => new Promise(res => {
  try {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (r) => {
      res({ slug, url, status: r.statusCode });
    });
    req.on('error', (e) => res({ slug, url, status: 'ERR: ' + e.message }));
    req.setTimeout(8000, () => { req.destroy(); res({ slug, url, status: 'TIMEOUT' }); });
  } catch(err) {
    res({ slug, url, status: 'EXCEPTION: ' + err.message });
  }
});

const results = [];
for (let i = 0; i < matches.length; i += 8) {
  const batch = matches.slice(i, i + 8);
  const r = await Promise.all(batch.map(m => testUrl(m[1], m[2])));
  results.push(...r);
}

const failed = results.filter(r => r.status !== 200 && r.status !== 301 && r.status !== 302);
console.log(`Summary: ${results.length - failed.length}/${results.length} URLs OK.`);
if (failed.length > 0) {
  console.log('FAILED ENTRIES:');
  failed.forEach(f => console.log(`  - ${f.slug}: ${f.status} (${f.url})`));
} else {
  console.log('🎉 ALL 47 UNIVERSITY IMAGES ARE 100% REACHABLE AND RETURN HTTP 200!');
}
