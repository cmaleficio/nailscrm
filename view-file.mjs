import fs from 'fs';
const content = fs.readFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', 'utf8');
const lines = content.split('\n');
for (let i = 87; i < 116; i++) {
  console.log(`${i+1}: ${lines[i]}`);
}