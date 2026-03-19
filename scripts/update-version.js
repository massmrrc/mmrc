import { writeFileSync } from 'fs';

const timestamp = Date.now().toString();
const versionData = JSON.stringify({ version: timestamp });

writeFileSync('dist/version.json', versionData);
console.log('Version updated to:', timestamp);
