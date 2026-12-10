import https from 'https';

// Find 50+ working Unsplash photos
const IDS = [
  "1541339907198-e08756dedf3f",
  "1562774053-701939374585",
  "1498243691581-b145c3f54a5a",
  "1523240795612-9a054b0db644",
  "1519452635265-7b1fbfd1e4e0",
  "1513694203232-719a280e022f",
  "1524178232363-1fb2b075b655",
  "1534447677768-be436bb09401",
  "1516483638261-f4dbaf036963",
  "1552832230-c0197dd311b5",
  "1533105079780-92b9be482077",
  "1555992336-fb0d29498b13",
  "1580582932707-520aed937b7b",
  "1592280771190-3e2e4d571952",
  "1607237138185-eedd9c632b0b",
  "1576495199011-eb94736d05d6",
  "1590012314607-cda9d9b699ae",
  "1544717305-2782549b5136",
  "1568602471122-7832951cc4c5",
  "1513635269975-59663e0ac1ad",
  "1509062522246-3755977927d7",
  "1564981797816-1043664bf78d",
  "1492538368677-f6e0afe31dcc",
  "1581092918056-0c4c3acd3789",
  "1524995997946-a1c2e315a42f",
  "1567427017947-545c5f8d16ad",
  "1526778548025-fa2f459cd5c1",
  "1571260899304-425eee4c7efc",
  // More candidates:
  "1522202176988-66273c2fd55f",
  "1517486808906-6ca8b3f04846",
  "1521737604893-d14cc237f11d",
  "1522071820081-009f0129c71c",
  "1531482615713-2afd69097998",
  "1524758631624-e2822e304c36",
  "1497633762265-9d179a990aa6",
  "1486406146926-c627a92ad1ab",
  "1477959858617-67f30bc75b82",
  "1513542789411-b6a5d4f31634",
  "1525921429624-479b6a26d84d",
  "1527891751199-7225231a6881",
  "1503676260728-1c00da094a0b",
  "1532012164546-f432f2e37771",
  "1516321318423-f06f85e504b3",
  "1491841573634-28140fc7ced7",
  "1495446815901-a7297e633e8d",
  "1501286353178-1ec881214838",
  "1519389950473-47ba0277781c",
  "1523287562758-66c7fc58967f",
  "1523580494863-6f3031224c94",
  "1526374965328-7f61d4dc18c5",
  "1528605248644-14dd04022da1",
  "1531545514256-b1400bc00f31",
  "1535982330050-f1c2fb79ff78"
];

const testId = (id) => new Promise((res) => {
  const url = `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
  const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (r) => {
    res({ id, url, status: r.statusCode });
  });
  req.on('error', () => res({ id, url, status: 'ERR' }));
  req.setTimeout(5000, () => { req.destroy(); res({ id, url, status: 'TIMEOUT' }); });
});

const results = [];
for (let i = 0; i < IDS.length; i += 8) {
  const batch = IDS.slice(i, i + 8);
  const r = await Promise.all(batch.map(testId));
  results.push(...r);
}

const ok = results.filter(r => r.status === 200);
console.log(`Verified ${ok.length} valid images out of ${IDS.length}!`);
console.log('Valid IDs:', ok.map(x => x.id));
