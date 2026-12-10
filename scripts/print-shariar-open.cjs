const shariar = require('./abroadwithshariar_data.json');
const calls = require('../src/data/calls.json');

console.log("=== ALL 20 'Open' CALLS IN ABROADWITHSHARIAR ===");
shariar.filter(s => s.status.toLowerCase() === 'open').forEach(s => {
  console.log(`[#${s.num}] ${s.university} | ${s.call} | Open: ${s.openDate} | Deadline: ${s.deadline} | Fee: €${s.fee} | Cert: ${s.certificate} | Link: ${s.applyLink}`);
});

console.log("\n=== ALL 'Upcoming' CALLS IN ABROADWITHSHARIAR (first 20) ===");
shariar.filter(s => s.status.toLowerCase() === 'upcoming').slice(0, 20).forEach(s => {
  console.log(`[#${s.num}] ${s.university} | ${s.call} | Open: ${s.openDate} | Deadline: ${s.deadline} | Fee: €${s.fee} | Cert: ${s.certificate} | Link: ${s.applyLink}`);
});
