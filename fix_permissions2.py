import re
with open('src/lib/permissions.ts', 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read()
# Remove the duplicate line
content = content.replace('  promotions: "Promociones",`n  promotions: "Promociones",', '  promotions: "Promociones",')
with open('src/lib/permissions.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")