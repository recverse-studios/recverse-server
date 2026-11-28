const fs = require('fs');
let content = fs.readFileSync('src/routes/rooms.js', 'utf8');
content = content.replace(
  /res\.json\(saves\.map\(s => \(\{[\s\S]*?\}\)\);/,
  'res.json([]);'
);
fs.writeFileSync('src/routes/rooms.js', content);
console.log('Done');