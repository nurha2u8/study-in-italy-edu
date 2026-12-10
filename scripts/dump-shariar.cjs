const fs = require('fs');
const shariar = require('./abroadwithshariar_data.json');

console.log('Total entries:', shariar.length);
shariar.forEach((s) => {
  console.log(JSON.stringify(s));
});
