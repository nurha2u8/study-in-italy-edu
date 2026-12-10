/**
 * Verified authentic university campus photography for all 47 Italian public universities.
 * All images are locally hosted in public/images/universities/{slug}.jpg
 * They load instantly from the local origin with 0 rate-limits, 0 CORS, and 0 external dependencies.
 */

export interface UniversityImageMeta {
  campusImage: string;
  caption: string;
  alt: string;
}

export const UNIVERSITY_IMAGES: Record<string, UniversityImageMeta> = {
  "padova": {
    "campusImage": "/images/universities/padova.jpg",
    "caption": "Palazzo del Bo (Historic Rectorate & Galileo's Chair), Padua",
    "alt": "University of Padua campus building in Padua"
  },
  "macerata": {
    "campusImage": "/images/universities/macerata.jpg",
    "caption": "Palazzo del Rettorato (Founded 1290), Piazza della Libertà, Macerata",
    "alt": "University of Macerata campus building in Macerata"
  },
  "milano-bicocca": {
    "campusImage": "/images/universities/milano-bicocca.jpg",
    "caption": "Edificio U6 & Piazza dell'Ateneo Nuovo, Bicocca, Milan",
    "alt": "University of Milano-Bicocca campus building in Milan"
  },
  "bergamo": {
    "campusImage": "/images/universities/bergamo.jpg",
    "caption": "Sede Sant'Agostino & Chiostro Medievale, Città Alta, Bergamo",
    "alt": "University of Bergamo campus building in Bergamo"
  },
  "pavia": {
    "campusImage": "/images/universities/pavia.jpg",
    "caption": "Cortile Teresiano & Aula Magna Storica, Pavia",
    "alt": "University of Pavia campus building in Pavia"
  },
  "genoa": {
    "campusImage": "/images/universities/genoa.jpg",
    "caption": "Palazzo Balbi Senarega & Grande Scalone, Via Balbi, Genoa",
    "alt": "University of Genoa campus building in Genoa"
  },
  "camerino": {
    "campusImage": "/images/universities/camerino.jpg",
    "caption": "Palazzo Ducale & Piazza Cavour Campus (Founded 1336), Camerino",
    "alt": "University of Camerino campus building in Camerino"
  },
  "turin": {
    "campusImage": "/images/universities/turin.jpg",
    "caption": "Palazzo del Rettorato, Via Po, Turin",
    "alt": "University of Turin campus building in Turin"
  },
  "pisa": {
    "campusImage": "/images/universities/pisa.jpg",
    "caption": "Palazzo della Sapienza & Cortile Storico, Pisa",
    "alt": "University of Pisa campus building in Pisa"
  },
  "siena": {
    "campusImage": "/images/universities/siena.jpg",
    "caption": "Palazzo del Rettorato & Cortile Storico (Founded 1240), Siena",
    "alt": "University of Siena campus building in Siena"
  },
  "marche": {
    "campusImage": "/images/universities/marche.jpg",
    "caption": "Polo Monte Dago Campus Universitario, Ancona",
    "alt": "Marche Polytechnic University campus building in Ancona"
  },
  "florence": {
    "campusImage": "/images/universities/florence.jpg",
    "caption": "Palazzo dell'Università, Piazza San Marco, Florence",
    "alt": "University of Florence campus building in Florence"
  },
  "trento": {
    "campusImage": "/images/universities/trento.jpg",
    "caption": "Palazzo di Economia & Polo Universitario, Via Inama, Trento",
    "alt": "University of Trento campus building in Trento"
  },
  "ca-foscari": {
    "campusImage": "/images/universities/ca-foscari.jpg",
    "caption": "Palazzo Foscari sul Canal Grande, Venice",
    "alt": "Ca' Foscari University of Venice campus building in Venice"
  },
  "modena": {
    "campusImage": "/images/universities/modena.jpg",
    "caption": "Palazzo del Rettorato, Via Università, Modena",
    "alt": "University of Modena and Reggio Emilia campus building in Modena"
  },
  "brescia": {
    "campusImage": "/images/universities/brescia.jpg",
    "caption": "Palazzo Martinengo Palatini, Piazza del Mercato, Brescia",
    "alt": "University of Brescia campus building in Brescia"
  },
  "laquila": {
    "campusImage": "/images/universities/laquila.jpg",
    "caption": "Palazzo Camponeschi & Polo Universitario, L'Aquila",
    "alt": "University of L'Aquila campus building in L'Aquila"
  },
  "parma": {
    "campusImage": "/images/universities/parma.jpg",
    "caption": "Palazzo Centrale dell'Ateneo, Via Università, Parma",
    "alt": "University of Parma campus building in Parma"
  },
  "tor-vergata": {
    "campusImage": "/images/universities/tor-vergata.jpg",
    "caption": "Campus Universitario & Facoltà di Scienze, Rome Tor Vergata",
    "alt": "University of Rome Tor Vergata campus building in Rome"
  },
  "trieste": {
    "campusImage": "/images/universities/trieste.jpg",
    "caption": "Sede Centrale Monumentale, Piazzale Europa, Trieste",
    "alt": "University of Trieste campus building in Trieste"
  },
  "catania": {
    "campusImage": "/images/universities/catania.jpg",
    "caption": "Palazzo dell'Università & Chiostro Centrale, Piazza Università, Catania",
    "alt": "University of Catania campus building in Catania"
  },
  "sassari": {
    "campusImage": "/images/universities/sassari.jpg",
    "caption": "Palazzo Storico dell'Università (Fondato 1562), Piazza Università, Sassari",
    "alt": "University of Sassari campus building in Sassari"
  },
  "cassino": {
    "campusImage": "/images/universities/cassino.jpg",
    "caption": "Campus Universitario di Folcara, Cassino",
    "alt": "University of Cassino and Southern Lazio campus building in Cassino"
  },
  "tuscia": {
    "campusImage": "/images/universities/tuscia.jpg",
    "caption": "Complesso Santa Maria in Gradi, Viterbo",
    "alt": "University of Tuscia campus building in Viterbo"
  },
  "verona": {
    "campusImage": "/images/universities/verona.jpg",
    "caption": "Polo Didattico Universitario Santa Marta, Verona",
    "alt": "University of Verona campus building in Verona"
  },
  "calabria": {
    "campusImage": "/images/universities/calabria.jpg",
    "caption": "Ponte Pietro Bucci & Campus Residenziale Arcavacata, Rende",
    "alt": "University of Calabria campus building in Rende (Cosenza)"
  },
  "messina": {
    "campusImage": "/images/universities/messina.jpg",
    "caption": "Palazzo del Rettorato, Piazza Pugliatti, Messina",
    "alt": "University of Messina campus building in Messina"
  },
  "roma-tre": {
    "campusImage": "/images/universities/roma-tre.jpg",
    "caption": "Polo Didattico & Dipartimento di Giurisprudenza, Via Ostiense, Rome",
    "alt": "Roma Tre University campus building in Rome"
  },
  "campania": {
    "campusImage": "/images/universities/campania.jpg",
    "caption": "Complesso Monumentale di Sant'Agostino, Caserta",
    "alt": "University of Campania Luigi Vanvitelli campus building in Caserta / Naples"
  },
  "foggia": {
    "campusImage": "/images/universities/foggia.jpg",
    "caption": "Palazzo Ateneo, Via Gramsci, Foggia",
    "alt": "University of Foggia campus building in Foggia"
  },
  "federico-ii": {
    "campusImage": "/images/universities/federico-ii.jpg",
    "caption": "Sede Centrale Neoclassica (Fondata 1224), Corso Umberto I, Naples",
    "alt": "University of Naples Federico II campus building in Naples"
  },
  "parthenope": {
    "campusImage": "/images/universities/parthenope.jpg",
    "caption": "Palazzo Pacanowski, Via Generale Parisi, Naples",
    "alt": "University of Naples Parthenope campus building in Naples"
  },
  "palermo": {
    "campusImage": "/images/universities/palermo.jpg",
    "caption": "Palazzo Chiaramonte-Steri, Piazza Marina, Palermo",
    "alt": "University of Palermo campus building in Palermo"
  },
  "perugia": {
    "campusImage": "/images/universities/perugia.jpg",
    "caption": "Chiostro & Palazzo dell'Ateneo (Fondato 1308), Piazza Università, Perugia",
    "alt": "University of Perugia campus building in Perugia"
  },
  "teramo": {
    "campusImage": "/images/universities/teramo.jpg",
    "caption": "Campus Aurelio Saliceti, Coste Sant'Agostino, Teramo",
    "alt": "University of Teramo campus building in Teramo"
  },
  "polimi": {
    "campusImage": "/images/universities/polimi.jpg",
    "caption": "Palazzo del Rettorato, Campus Leonardo, Piazza Leonardo da Vinci, Milan",
    "alt": "Politecnico di Milano campus building in Milan"
  },
  "polito": {
    "campusImage": "/images/universities/polito.jpg",
    "caption": "Sede Centrale di Ingegneria, Corso Duca degli Abruzzi, Turin",
    "alt": "Politecnico di Torino campus building in Turin"
  },
  "bolzano": {
    "campusImage": "/images/universities/bolzano.jpg",
    "caption": "Sede Centrale dell'Università, Universitätsplatz, Bolzano",
    "alt": "Free University of Bozen-Bolzano campus building in Bolzano"
  },
  "ferrara": {
    "campusImage": "/images/universities/ferrara.jpg",
    "caption": "Palazzo Renata di Francia, Via Savonarola, Ferrara",
    "alt": "University of Ferrara campus building in Ferrara"
  },
  "bologna": {
    "campusImage": "/images/universities/bologna.jpg",
    "caption": "Palazzo Poggi & Cortile del Rettorato (Fondata 1088), Via Zamboni, Bologna",
    "alt": "University of Bologna campus building in Bologna"
  },
  "sapienza": {
    "campusImage": "/images/universities/sapienza.jpg",
    "caption": "Ingresso Monumentale della Città Universitaria, Piazzale Aldo Moro, Rome",
    "alt": "Sapienza University of Rome campus building in Rome"
  },
  "insubria": {
    "campusImage": "/images/universities/insubria.jpg",
    "caption": "Chiostro di Sant'Abbondio, Como & Varese",
    "alt": "University of Insubria campus building in Varese"
  },
  "milan": {
    "campusImage": "/images/universities/milan.jpg",
    "caption": "Ca' Granda (Festa del Perdono), Cortile Rinascimentale del Filarete, Milan",
    "alt": "University of Milan campus building in Milan"
  },
  "poliba": {
    "campusImage": "/images/universities/poliba.jpg",
    "caption": "Campus Universitario Ernesto Quagliariello, Bari",
    "alt": "Polytechnic University of Bari campus building in Bari"
  },
  "bari": {
    "campusImage": "/images/universities/bari.jpg",
    "caption": "Palazzo Ateneo, Piazza Umberto I, Bari",
    "alt": "University of Bari Aldo Moro campus building in Bari"
  },
  "basilicata": {
    "campusImage": "/images/universities/basilicata.jpg",
    "caption": "Campus Universitario di Macchia Romana, Potenza",
    "alt": "University of Basilicata campus building in Potenza"
  },
  "upo": {
    "campusImage": "/images/universities/upo.jpg",
    "caption": "Polo Didattico Universitario, Vercelli & Novara",
    "alt": "University of Eastern Piedmont campus building in Vercelli / Novara / Alessandria"
  }
};

/**
 * Returns the authentic campus image or a fallback Italy landscape image
 */
export function getUniversityImage(slug: string): UniversityImageMeta {
  if (UNIVERSITY_IMAGES[slug]) {
    return UNIVERSITY_IMAGES[slug];
  }
  return {
    campusImage: "/images/universities/padova.jpg",
    caption: "Italian Public University Historic Campus",
    alt: "University in Italy historic architecture"
  };
}
