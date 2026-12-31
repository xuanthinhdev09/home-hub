const fs = require('node:fs');
const sandbox = {window: {}};
require('node:vm').runInNewContext(fs.readFileSync(__dirname + '/config.js', 'utf8'), sandbox);
const file = __dirname + '/stats.json';
const stats = JSON.parse(fs.readFileSync(file, 'utf8'));
stats.rooms = sandbox.window.HOUSE_ROOMS;
fs.writeFileSync(file, JSON.stringify(stats, null, 2) + '\n');
