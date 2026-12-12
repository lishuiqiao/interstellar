const fs=require('node:fs'), path=require('node:path');
const code=['physics.js','validate.js'].map(f=>fs.readFileSync(path.resolve(__dirname,f),'utf8')).join('\n');
new Function('require',code)(require);
