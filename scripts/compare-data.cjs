const fs = require('fs');
const shariar = require('./abroadwithshariar_data.json');
const calls = require('../src/data/calls.json');
const unis = require('../src/data/universities.json');

console.log('Total abroadwithshariar entries:', shariar.length);

// Print all 84 entries from abroadwithshariar
shariar.forEach((s) => {
  console.log(
    `#${s.num} | ${s.university} | Call: ${s.call} | Open: ${s.openDate} | Deadline: ${s.deadline} | Fee: ${s.fee} | Cert: ${s.certificate} | Status: ${s.status} | Link: ${s.applyLink}`
  );
});
