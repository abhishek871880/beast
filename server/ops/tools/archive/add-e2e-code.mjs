import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\src\\tenant-data.json';
const d=JSON.parse(fs.readFileSync(p,'utf8'));
d.enrollmentCodes=d.enrollmentCodes||[];
d.enrollmentCodes=d.enrollmentCodes.filter(x=>x[0]!=='E2E5E2A1');
d.enrollmentCodes.push(['E2E5E2A1',{clientId:'client-f8270501547d',createdAt:Date.now(),expiresAt:Date.now()+86400000,used:false}]);
fs.writeFileSync(p,JSON.stringify(d,null,2));
console.log('E2E_CODE_ADDED');