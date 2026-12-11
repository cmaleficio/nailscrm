import fs from 'fs';
const content = fs.readFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', 'utf8');
const lines = content.split('\n');
for (let i = 90; i < 105; i++) {
  const line = lines[i];
  const bytes = [...line].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join(' ');
  console.log(`${i+1}: [${bytes}] ${line}`);
}