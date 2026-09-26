import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT='C:\\Users\\MPEZ\\.beast-workspace\\chain';
const DB_DIR=path.join(ROOT,'server','data');
const DB_PATH=path.join(DB_DIR,'beast.db');
const MEDIA_DIR=path.join(DB_DIR,'media');

fs.mkdirSync(DB_DIR,{recursive:true});
for(const dir of ['images','videos','thumbnails','events']) fs.mkdirSync(path.join(MEDIA_DIR,dir),{recursive:true});

const db=new DatabaseSync(DB_PATH);
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS clients (
 client_id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
 user_id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL,
 role TEXT NOT NULL, client_id TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL,
 created_at TEXT NOT NULL, FOREIGN KEY(client_id) REFERENCES clients(client_id)
);
CREATE TABLE IF NOT EXISTS devices (
 device_id TEXT PRIMARY KEY, name TEXT NOT NULL, agent_version TEXT NOT NULL,
 modules_json TEXT NOT NULL, last_seen_ms INTEGER NOT NULL, client_id TEXT NOT NULL,
 created_at TEXT NOT NULL, FOREIGN KEY(client_id) REFERENCES clients(client_id)
);
CREATE TABLE IF NOT EXISTS enrollment_codes (
 code TEXT PRIMARY KEY, client_id TEXT NOT NULL, created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, device_id TEXT, used_at TEXT,
 FOREIGN KEY(client_id) REFERENCES clients(client_id)
);
CREATE TABLE IF NOT EXISTS audit_log (
 id TEXT PRIMARY KEY, at TEXT NOT NULL, action TEXT NOT NULL, details_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS media_assets (
 id TEXT PRIMARY KEY, client_id TEXT NOT NULL, device_id TEXT, kind TEXT NOT NULL,
 file_path TEXT NOT NULL, mime_type TEXT, size_bytes INTEGER, sha256 TEXT,
 created_at TEXT NOT NULL, metadata_json TEXT
);
`);
function count(table){return Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n);}
function migrateLegacy(){
 const legacy=path.join(ROOT,'server','src','tenant-data.json');
 if(count('clients')||!fs.existsSync(legacy)) return;
 const data=JSON.parse(fs.readFileSync(legacy,'utf8'));
 const tx=db.prepare('BEGIN');tx.run();
 try{
  const c=db.prepare('INSERT OR IGNORE INTO clients VALUES (?,?,?)');
  for(const x of data.clients||[]) c.run(x.clientId,x.name,x.createdAt);
  const u=db.prepare('INSERT OR IGNORE INTO users VALUES (?,?,?,?,?,?,?,?)');
  for(const x of data.users||[]) u.run(x.userId,x.username,x.displayName,x.role,x.clientId,x.salt,x.hash,x.createdAt||new Date().toISOString());
  const d=db.prepare('INSERT OR IGNORE INTO devices VALUES (?,?,?,?,?,?,?)');
  for(const x of data.devices||[]) d.run(x.deviceId,x.name||'Android Device',x.agentVersion||'',JSON.stringify(x.modules||[]),Number(x.lastSeenMs||0),x.clientId,new Date().toISOString());
  const e=db.prepare('INSERT OR IGNORE INTO enrollment_codes VALUES (?,?,?,?,?,?,?)');
  for(const [code,x] of data.enrollmentCodes||[]) e.run(code,x.clientId,x.createdAt,x.expiresAt,x.used?1:0,x.deviceId||null,x.usedAt||null);
  const a=db.prepare('INSERT OR IGNORE INTO audit_log VALUES (?,?,?,?)');
  for(const x of data.auditLog||[]) {const {id,at,action,...details}=x;a.run(id,at,action,JSON.stringify(details));}
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}
migrateLegacy();

export function loadState(){
 const clients=db.prepare('SELECT client_id AS clientId,name,created_at AS createdAt FROM clients').all();
 const users=db.prepare('SELECT user_id AS userId,username,display_name AS displayName,role,client_id AS clientId,salt,hash,created_at AS createdAt FROM users').all();
 const devices=db.prepare('SELECT device_id AS deviceId,name,agent_version AS agentVersion,modules_json,last_seen_ms AS lastSeenMs,client_id AS clientId,created_at AS createdAt FROM devices').all().map(x=>({...x,modules:JSON.parse(x.modules_json)}));
 const enrollmentCodes=db.prepare('SELECT code,client_id AS clientId,created_at AS createdAt,expires_at AS expiresAt,used,device_id AS deviceId,used_at AS usedAt FROM enrollment_codes').all().map(x=>({...x,used:!!x.used}));
 const auditLog=db.prepare('SELECT id,at,action,details_json FROM audit_log ORDER BY at').all().map(x=>({id:x.id,at:x.at,action:x.action,...JSON.parse(x.details_json)}));
 return {clients,users,devices,enrollmentCodes,auditLog};
}
export function persistState({clients,users,devices,enrollmentCodes,auditLog}){
 const tx=db.prepare('BEGIN');tx.run();
 try{
  db.exec('DELETE FROM clients;DELETE FROM users;DELETE FROM devices;DELETE FROM enrollment_codes;DELETE FROM audit_log;');
  const c=db.prepare('INSERT INTO clients VALUES (?,?,?)');
  for(const x of clients) c.run(x.clientId,x.name,x.createdAt);
  const u=db.prepare('INSERT INTO users VALUES (?,?,?,?,?,?,?,?)');
  for(const x of users) u.run(x.userId,x.username,x.displayName,x.role,x.clientId,x.salt,x.hash,x.createdAt||new Date().toISOString());
  const d=db.prepare('INSERT INTO devices VALUES (?,?,?,?,?,?,?)');
  for(const x of devices) d.run(x.deviceId,x.name,x.agentVersion,JSON.stringify(x.modules||[]),Number(x.lastSeenMs||0),x.clientId,x.createdAt||new Date().toISOString());
  const e=db.prepare('INSERT INTO enrollment_codes VALUES (?,?,?,?,?,?,?)');
  for(const [code,x] of enrollmentCodes) e.run(code,x.clientId,x.createdAt,x.expiresAt,x.used?1:0,x.deviceId||null,x.usedAt||null);
  const a=db.prepare('INSERT INTO audit_log VALUES (?,?,?,?)');
  for(const x of auditLog.slice(-5000)){const {id,at,action,...details}=x;a.run(id,at,action,JSON.stringify(details));}
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}
export function saveMediaAsset(asset){
 const id=asset.id, now=asset.createdAt||new Date().toISOString();
 db.prepare('INSERT INTO media_assets (id,client_id,device_id,kind,file_path,mime_type,size_bytes,sha256,created_at,metadata_json) VALUES (?,?,?,?,?,?,?,?,?,?)')
   .run(id,asset.clientId,asset.deviceId,asset.kind,asset.filePath,asset.mimeType||null,asset.sizeBytes||0,asset.sha256||null,now,JSON.stringify(asset.metadata||{}));
 return id;
}
export function listMediaAssets(deviceId,kind){
 const rows=kind
   ? db.prepare('SELECT * FROM media_assets WHERE device_id=? AND kind=? ORDER BY created_at DESC').all(deviceId,kind)
   : db.prepare('SELECT * FROM media_assets WHERE device_id=? ORDER BY created_at DESC').all(deviceId);
 return rows.map(x=>({...x,metadata:x.metadata_json?JSON.parse(x.metadata_json):{}}));
}
export {DB_PATH,MEDIA_DIR};
