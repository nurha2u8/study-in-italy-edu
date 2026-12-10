import https from 'https';
import fs from 'fs';
import path from 'path';

// Exact Italian Wikipedia titles for all 47 universities
const WIKI_MAPPING = {
  "padova": "Università_degli_Studi_di_Padova",
  "macerata": "Università_degli_Studi_di_Macerata",
  "milano-bicocca": "Università_degli_Studi_di_Milano-Bicocca",
  "bergamo": "Università_degli_Studi_di_Bergamo",
  "pavia": "Università_degli_Studi_di_Pavia",
  "genoa": "Università_degli_Studi_di_Genova",
  "camerino": "Università_degli_Studi_di_Camerino",
  "turin": "Università_degli_Studi_di_Torino",
  "pisa": "Università_di_Pisa",
  "siena": "Università_degli_Studi_di_Siena",
  "marche": "Università_politecnica_delle_Marche",
  "florence": "Università_degli_Studi_di_Firenze",
  "trento": "Università_degli_Studi_di_Trento",
  "ca-foscari": "Università_Ca'_Foscari_Venezia",
  "modena": "Università_degli_Studi_di_Modena_e_Reggio_Emilia",
  "brescia": "Università_degli_Studi_di_Brescia",
  "laquila": "Università_degli_Studi_dell'Aquila",
  "parma": "Università_degli_Studi_di_Parma",
  "tor-vergata": "Università_degli_Studi_di_Roma_Tor_Vergata",
  "trieste": "Università_degli_Studi_di_Trieste",
  "catania": "Università_degli_Studi_di_Catania",
  "sassari": "Università_degli_Studi_di_Sassari",
  "cassino": "Università_degli_Studi_di_Cassino_e_del_Lazio_Meridionale",
  "tuscia": "Università_degli_Studi_della_Tuscia",
  "verona": "Università_degli_Studi_di_Verona",
  "calabria": "Università_della_Calabria",
  "messina": "Università_degli_Studi_di_Messina",
  "roma-tre": "Università_degli_Studi_Roma_Tre",
  "campania": "Università_degli_Studi_della_Campania_Luigi_Vanvitelli",
  "foggia": "Università_degli_Studi_di_Foggia",
  "federico-ii": "Università_degli_Studi_di_Napoli_Federico_II",
  "parthenope": "Università_degli_Studi_di_Napoli_Parthenope",
  "palermo": "Università_degli_Studi_di_Palermo",
  "perugia": "Università_degli_Studi_di_Perugia",
  "teramo": "Università_degli_Studi_di_Teramo",
  "polimi": "Politecnico_di_Milano",
  "polito": "Politecnico_di_Torino",
  "bolzano": "Libera_Università_di_Bolzano",
  "ferrara": "Università_degli_Studi_di_Ferrara",
  "bologna": "Università_di_Bologna",
  "sapienza": "Sapienza_-_Università_di_Roma",
  "insubria": "Università_degli_Studi_dell'Insubria",
  "milan": "Università_degli_Studi_di_Milano",
  "poliba": "Politecnico_di_Bari",
  "bari": "Università_degli_Studi_di_Bari_Aldo_Moro",
  "basilicata": "Università_degli_Studi_della_Basilicata",
  "upo": "Università_degli_Studi_del_Piemonte_Orientale_Amedeo_Avogadro"
};

const USER_AGENT = 'EuroBanglaStudyInItaly/1.0 (info@eurobangla.org; https://abroadwithshariar.com)';

function fetchMediaList(title) {
  return new Promise((resolve) => {
    const url = 'https://it.wikipedia.org/api/rest_v1/page/media-list/' + encodeURIComponent(title);
    const req = https.get(url, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({});
        }
      });
    });
    req.on('error', () => resolve({}));
  });
}

function downloadFile(url, dest) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      if (res.statusCode === 200) {
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve(true);
        });
      } else if (res.statusCode === 301 || res.statusCode === 302) {
        downloadFile(res.headers.location, dest).then(resolve);
      } else {
        resolve(false);
      }
    });
    req.on('error', () => resolve(false));
    req.setTimeout(15000, () => { req.destroy(); resolve(false); });
  });
}

async function processUniversity(slug, wikiTitle, outDir) {
  const destPath = path.join(outDir, `${slug}.jpg`);
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 10000) {
    console.log(`[EXISTS] ${slug}`);
    return { slug, ok: true };
  }

  const media = await fetchMediaList(wikiTitle);
  const items = media.items || [];
  
  // Find real photo (skip svg, seals, logos, coats of arms, maps)
  const photos = items.filter(item => {
    const t = (item.title || '').toLowerCase();
    return item.type === 'image' && 
      !t.endsWith('.svg') && 
      !t.includes('logo') && 
      !t.includes('seal') && 
      !t.includes('stemma') && 
      !t.includes('icon') && 
      !t.includes('banner') &&
      !t.includes('mappa');
  });

  if (photos.length === 0) {
    console.log(`[NO PHOTOS FOUND] ${slug}`);
    return { slug, ok: false };
  }

  // Try top photos until one downloads successfully
  for (const p of photos.slice(0, 4)) {
    const src = p.srcset?.[0]?.src || '';
    const match = src.match(/wikipedia\/([^\/]+)\/thumb\/([^\/]+)\/([^\/]+)\/([^\/]+)\//);
    if (!match) continue;

    const directUrl = `https://upload.wikimedia.org/wikipedia/${match[1]}/${match[2]}/${match[3]}/${match[4]}`;
    const success = await downloadFile(directUrl, destPath);
    if (success && fs.existsSync(destPath) && fs.statSync(destPath).size > 5000) {
      console.log(`[OK] ${slug}: downloaded ${p.title} (${fs.statSync(destPath).size} bytes)`);
      return { slug, ok: true, photoTitle: p.title };
    }
  }

  console.log(`[FAILED DOWNLOAD] ${slug}`);
  return { slug, ok: false };
}

(async () => {
  const outDir = 'public/images/universities';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const entries = Object.entries(WIKI_MAPPING);
  console.log(`Starting real campus image download for ${entries.length} universities...`);

  let count = 0;
  for (const [slug, title] of entries) {
    await processUniversity(slug, title, outDir);
    count++;
    // brief polite delay to be respectful to Wikimedia servers
    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\nFinished processing ${count} universities.`);
})();
