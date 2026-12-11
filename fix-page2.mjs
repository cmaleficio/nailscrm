import fs from 'fs';
let content = fs.readFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', 'utf8');
const lines = content.split('\n');

// Lines 97-102 (0-indexed 96-101) need to be fixed
// Line 97 (idx 96): <div className="text-sm text-gray-600 mt-1">
// Line 98 (idx 97): {enabled
// Line 99 (idx 98): ? "Las facturas..."
// Line 100 (idx 99): : "Solo se registrara..."
// Line 101 (idx 100): }
// Line 102 (idx 101): </div>

console.log('Line 97:', JSON.stringify(lines[96]));
console.log('Line 98:', JSON.stringify(lines[97]));
console.log('Line 99:', JSON.stringify(lines[98]));
console.log('Line 100:', JSON.stringify(lines[99]));
console.log('Line 101:', JSON.stringify(lines[100]));
console.log('Line 102:', JSON.stringify(lines[101]));

// Replace lines 97-102 with new version
lines[97] = '                {enabled ? "Las facturas se generaran automaticamente al completar citas" : "Solo se registrara deuda CxC (CxC registrada, sin facturas legales)"}';
lines.splice(98, 3); // Remove lines 99, 100, 101 (the old ternary parts and closing brace)

content = lines.join('\n');
fs.writeFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', content);
console.log('Fixed!');