const fs = require('fs');

const content = fs.readFileSync('app/[slug]/cashier-fnb/page.js', 'utf8');

// Find all JSX tags like <ComponentName ... or <ComponentName>
const tagRegex = /<([A-Z][a-zA-Z0-9]*)/g;
const tags = new Set();
let match;
while ((match = tagRegex.exec(content)) !== null) {
  tags.add(match[1]);
}

// Find all imports from 'lucide-react'
const importRegex = /import\s+{[^}]+}\s+from\s+'lucide-react'/g;
const importBlock = content.match(importRegex);
console.log('JSX Tags starting with uppercase:', Array.from(tags));
console.log('Import blocks:', importBlock);
