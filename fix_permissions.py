import re
with open('src/lib/permissions.ts', 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read()
content = content.replace('backups: "Respaldos y restauraci.n",', 'backups: "Respaldos y restauraci.n",\n  promotions: "Promociones",')
with open('src/lib/permissions.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")