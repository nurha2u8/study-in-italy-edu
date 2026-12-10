// Script to fetch verified official campus photos for all 47 Italian universities
const WIKI_TITLES = {
  "polimi": "Politecnico_di_Milano",
  "polito": "Politecnico_di_Torino",
  "poliba": "Politecnico_di_Bari",
  "sapienza": "Sapienza_Università_di_Roma",
  "bologna": "Università_di_Bologna",
  "padova": "Università_degli_Studi_di_Padova",
  "milan": "Università_degli_Studi_di_Milano",
  "milano-bicocca": "Università_degli_Studi_di_Milano-Bicocca",
  "pavia": "Università_degli_Studi_di_Pavia",
  "turin": "Università_degli_Studi_di_Torino",
  "pisa": "Università_di_Pisa",
  "florence": "Università_degli_Studi_di_Firenze",
  "ca-foscari": "Università_Ca'_Foscari_Venezia",
  "genoa": "Università_degli_Studi_di_Genova",
  "trento": "Università_degli_Studi_di_Trento",
  "trieste": "Università_degli_Studi_di_Trieste",
  "roma-tre": "Università_degli_Studi_Roma_Tre",
  "tor-vergata": "Università_degli_Studi_di_Roma_Tor_Vergata",
  "federico-ii": "Università_degli_Studi_di_Napoli_Federico_II",
  "parthenope": "Università_degli_Studi_di_Napoli_Parthenope",
  "campania": "Università_degli_Studi_della_Campania_Luigi_Vanvitelli",
  "bergamo": "Università_degli_Studi_di_Bergamo",
  "brescia": "Università_degli_Studi_di_Brescia",
  "verona": "Università_degli_Studi_di_Verona",
  "parma": "Università_degli_Studi_di_Parma",
  "modena": "Università_degli_Studi_di_Modena_e_Reggio_Emilia",
  "ferrara": "Università_degli_Studi_di_Ferrara",
  "siena": "Università_degli_Studi_di_Siena",
  "perugia": "Università_degli_Studi_di_Perugia",
  "marche": "Università_Politecnica_delle_Marche",
  "macerata": "Università_degli_Studi_di_Macerata",
  "camerino": "Università_degli_Studi_di_Camerino",
  "laquila": "Università_degli_Studi_dell'Aquila",
  "teramo": "Università_degli_Studi_di_Teramo",
  "bari": "Università_degli_Studi_di_Bari_Aldo_Moro",
  "foggia": "Università_degli_Studi_di_Foggia",
  "calabria": "Università_della_Calabria",
  "messina": "Università_degli_Studi_di_Messina",
  "catania": "Università_degli_Studi_di_Catania",
  "palermo": "Università_degli_Studi_di_Palermo",
  "cagliari": "Università_degli_Studi_di_Cagliari",
  "sassari": "Università_degli_Studi_di_Sassari",
  "bolzano": "Libera_Università_di_Bolzano",
  "insubria": "Università_degli_Studi_dell'Insubria",
  "cassino": "Università_degli_Studi_di_Cassino_e_del_Lazio_Meridionale",
  "tuscia": "Università_degli_Studi_della_Tuscia",
  "basilicata": "Università_degli_Studi_della_Basilicata",
  "upo": "Università_degli_Studi_del_Piemonte_Orientale_Amedeo_Avogadro"
};

async function main() {
  const results = {};
  for (const [slug, title] of Object.entries(WIKI_TITLES)) {
    try {
      const res = await fetch(`https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
        headers: { 'User-Agent': 'EuroBanglaStudyInItaly/1.0 (info@eurobangla.org)' }
      });
      const data = await res.json();
      const img = data.originalimage?.source || data.thumbnail?.source;
      results[slug] = {
        title: data.title,
        image: img || null,
        description: data.description || null
      };
      console.log(`[OK] ${slug}: ${img ? 'FOUND' : 'NO_IMG'}`);
      await new Promise(r => setTimeout(r, 150));
    } catch (err) {
      console.log(`[ERR] ${slug}: ${err.message}`);
    }
  }
  console.log('\n--- RESULTS SUMMARY ---');
  console.log(JSON.stringify(results, null, 2));
}

main();
