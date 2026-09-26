import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\admin\\index.html';
let s=fs.readFileSync(p,'utf8');
s=s.replace("function showApp(s){login.classList.add('hidden');app.classList.remove('hidden');document.querySelector('#identity').textContent=(s.user.displayName||s.user.username)+' • '+s.user.role+' • '+(s.client?.name||'');s.user.role==='platform_admin'?renderPlatform():renderClient(s)}",
"function showApp(s){if(s.user.role!=='platform_admin'){location.href='/user.html';return}login.classList.add('hidden');app.classList.remove('hidden');document.querySelector('#identity').textContent=(s.user.displayName||s.user.username)+' • '+s.user.role+' • '+(s.client?.name||'');renderPlatform()}");
s=s.replace("if(!r.ok){alert(r.error||'User creation failed');return}alert('User created. Give them the username and password you entered.');manageClient(cid)};",
"if(!r.ok){const msg={username_required:'Enter a login username.',username_exists:'That username is already in use.',password_too_short:'Password must be at least 8 characters.',password_too_long:'Password is too long.'}[r.error]||r.error||'User creation failed';alert(msg);return}alert('User created. Give them the username and password you entered.');manageClient(cid)};");
fs.writeFileSync(p,s);
console.log('admin ui patched');
