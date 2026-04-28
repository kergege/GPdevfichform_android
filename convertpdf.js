const fs = require('fs');
const b = fs.readFileSync('assets/DOC_REA_001_Fiche_de_Formation.pdf').toString('base64');
fs.writeFileSync('src/pdfBase64.js', 'export const PDF_BASE64 = `' + b + '`;');
console.log('Done!');