import fs from 'fs';
let content = fs.readFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', 'utf8');

// Replace the problematic ternary
const oldText = `              <div className="text-sm text-gray-600 mt-1">
                {enabled
                  ? "Las facturas se generaran automaticamente al completar citas"
                  : "Solo se registrara deuda CxC (CxC registrada, sin facturas legales)"}
                }
              </div>`;

const newText = `              <div className="text-sm text-gray-600 mt-1">
                {enabled ? "Las facturas se generaran automaticamente al completar citas" : "Solo se registrara deuda CxC (CxC registrada, sin facturas legales)"}
              </div>`;

if (content.includes(oldText)) {
  content = content.replace(oldText, newText);
  fs.writeFileSync('src/app/dashboard/settings/invoice-settings/page.tsx', content);
  console.log('Fixed!');
} else {
  console.log('Old text not found');
}