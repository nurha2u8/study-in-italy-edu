const fs = require('fs');

async function parseTable() {
  const res = await fetch('https://abroadwithshariar.com/italian-university-list/', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  const html = await res.text();
  const tableMatch = html.match(/<table[\s\S]*?<\/table>/i);
  if (!tableMatch) return console.log('No table');
  const table = tableMatch[0];
  
  const rows = [];
  const trMatches = table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const tr of trMatches) {
    const tds = [];
    const tdMatches = tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi);
    for (const td of tdMatches) {
      let content = td[1];
      const hrefMatch = content.match(/href=["']([^"']+)["']/i);
      const href = hrefMatch ? hrefMatch[1] : null;
      let text = content
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#8217;/g, "'")
        .replace(/&#8211;/g, "-")
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      tds.push({ text, href });
    }
    if (tds.length > 0) {
      rows.push(tds);
    }
  }
  
  console.log('Total rows parsed:', rows.length);
  const parsedData = rows.map((r) => ({
    num: r[0]?.text,
    university: r[1]?.text,
    applyLink: r[2]?.href || r[2]?.text,
    tutorialLink: r[3]?.href || r[3]?.text,
    fee: r[4]?.text,
    certificate: r[5]?.text,
    openDate: r[6]?.text,
    deadline: r[7]?.text,
    call: r[8]?.text,
    status: r[9]?.text
  }));
  
  fs.writeFileSync('C:/Users/Asus/Music/study-in-italy-guide/scripts/abroadwithshariar_data.json', JSON.stringify(parsedData, null, 2));
  console.log('Saved to scripts/abroadwithshariar_data.json');
}

parseTable().catch(console.error);
