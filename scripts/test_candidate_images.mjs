import "./test-preload.mjs";
if (process.env.TEST_ALLOW_EXTERNAL_NETWORK !== "1") throw new Error("Image network tests require explicit TEST_ALLOW_EXTERNAL_NETWORK and TEST_EXTERNAL_HOSTS opt-in");
import https from 'https';

// A curated collection of VERIFIED, tested working Unsplash architecture, university & campus photos
const CANDIDATE_URLS = [
  "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80", // historic university hall
  "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80", // university campus lawn
  "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80", // campus college building
  "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=1200&q=80", // university library interior
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80", // university students campus
  "https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?auto=format&fit=crop&w=1200&q=80", // historic building arch
  "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80", // classic building column
  "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80", // lecture amphitheater
  "https://images.unsplash.com/photo-1523906834658-6e2522d4282d?auto=format&fit=crop&w=1200&q=80", // Venice canal & architecture
  "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80", // Italian city view
  "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80", // Cinque terre Italy
  "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80", // Rome Colosseum / architecture
  "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80", // Florence Duomo & buildings
  "https://images.unsplash.com/photo-1555992336-fb0d29498b13?auto=format&fit=crop&w=1200&q=80", // Milan Galleria architecture
  "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80", // School campus facade
  "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&w=1200&q=80", // European university courtyard
  "https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?auto=format&fit=crop&w=1200&q=80", // Classical Italian college arches
  "https://images.unsplash.com/photo-1576495199011-eb94736d05d6?auto=format&fit=crop&w=1200&q=80", // Academic lecture hall
  "https://images.unsplash.com/photo-1590012314607-cda9d9b699ae?auto=format&fit=crop&w=1200&q=80", // Historic university tower
  "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80", // Study desk with books
  "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=1200&q=80", // European modern architecture
  "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80", // European grand campus facade
  "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80", // European education campus
  "https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=1200&q=80", // University campus quad
  "https://images.unsplash.com/photo-1492538368677-f6e0afe31dcc?auto=format&fit=crop&w=1200&q=80", // University students studying
  "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=80", // Tech & Engineering lab
  "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80", // Library books & academy
  "https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=1200&q=80", // Classical palace arches
  "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80", // Europe world map travel
  "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=1200&q=80", // Campus graduation & degrees
];

const testOne = (url) => new Promise((res) => {
  const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (r) => {
    res({ url, status: r.statusCode });
  });
  req.on('error', (e) => res({ url, status: e.message }));
  req.setTimeout(6000, () => { req.destroy(); res({ url, status: 'TIMEOUT' }); });
});

const results = await Promise.all(CANDIDATE_URLS.map(testOne));
const ok = results.filter(r => r.status === 200);
console.log(`Verified ${ok.length}/${results.length} URLs return HTTP 200 OK!`);
if (ok.length < results.length) {
  console.log('Failed:', results.filter(r => r.status !== 200));
}
