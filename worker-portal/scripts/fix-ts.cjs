const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src/pages/worker');
const files = fs.readdirSync(dir);

files.forEach(file => {
  if (file.endsWith('.tsx')) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Fix import
    content = content.replace(/import\s+\{.*useOutletContext.*\}\s+from\s+"react"/g, (match) => {
      return match.replace('"react"', '"react-router-dom"');
    });

    // Fix implicit any in MyDocuments.tsx
    if (file === 'MyDocuments.tsx') {
      content = content.replace(/\(doc, i\) => \(/g, '(doc: string, i: number) => (');
    }

    fs.writeFileSync(filePath, content, 'utf8');
  }
});
