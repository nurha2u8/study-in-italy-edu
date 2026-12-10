import fs from 'fs';
import path from 'path';

const imgFile = fs.readFileSync('src/data/university-images.ts', 'utf8');
const data = JSON.parse(fs.readFileSync('src/data/universities.json', 'utf8'));
const slugs = data.map(x => x.slug);
const missing = slugs.filter(s => !imgFile.includes(`"${s}":`));
console.log('Total slugs:', slugs.length);
console.log('Missing image entries:', missing);
// Check which images match
const matched = slugs.filter(s => imgFile.includes(`"${s}":`));
console.log('Matched:', matched.length);
