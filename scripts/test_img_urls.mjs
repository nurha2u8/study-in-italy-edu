import "./test-preload.mjs";
if (process.env.TEST_ALLOW_EXTERNAL_NETWORK !== "1") throw new Error("Image network tests require explicit TEST_ALLOW_EXTERNAL_NETWORK and TEST_EXTERNAL_HOSTS opt-in");
// Script to test which image URLs are broken
import https from 'https';

const IMGS = {
  "macerata": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Universit%C3%A0_di_Macerata_Piazza_della_Libert%C3%A0.jpg/1280px-Universit%C3%A0_di_Macerata_Piazza_della_Libert%C3%A0.jpg",
  "milano-bicocca": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Universit%C3%A0_degli_Studi_di_Milano-Bicocca_-_Edificio_U6.jpg/1280px-Universit%C3%A0_degli_Studi_di_Milano-Bicocca_-_Edificio_U6.jpg",
  "bergamo": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Bergamo_Citt%C3%A0_Alta_Sant%27Agostino.jpg/1280px-Bergamo_Citt%C3%A0_Alta_Sant%27Agostino.jpg",
  "brescia": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Palazzo_Martinengo_Palatini_Brescia.jpg/1280px-Palazzo_Martinengo_Palatini_Brescia.jpg",
  "campania": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Caserta_-_Complesso_Sant%27Agostino_Universit%C3%A0.jpg/1280px-Caserta_-_Complesso_Sant%27Agostino_Universit%C3%A0.jpg",
  "upo": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Universit%C3%A0_degli_studi_del_Piemonte_orientale_Sede_di_Vercelli.jpg/1280px-Universit%C3%A0_degli_studi_del_Piemonte_orientale_Sede_di_Vercelli.jpg",
  "basilicata": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Campus_Macchia_Romana_Potenza.jpg/1280px-Campus_Macchia_Romana_Potenza.jpg",
  "cassino": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Campus_Folcara_Cassino.jpg/1280px-Campus_Folcara_Cassino.jpg",
};

function checkUrl(name, url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      resolve({ name, status: res.statusCode, ok: res.statusCode === 200 });
    }).on('error', (err) => {
      resolve({ name, status: 'ERROR', ok: false, err: err.message });
    });
  });
}

const results = await Promise.all(Object.entries(IMGS).map(([k, v]) => checkUrl(k, v)));
results.forEach(r => console.log(r.ok ? '✓' : '✗', r.name, r.status));
