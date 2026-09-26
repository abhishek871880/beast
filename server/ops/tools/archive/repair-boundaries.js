const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace('}        body.addView','}\\n        body.addView');
s=s.replace(')        body.addView',')\\n        body.addView');
s=s.replace('}        private','}\\n        private');
fs.writeFileSync(p,s);console.log('BOUNDARIES_REPAIRED');