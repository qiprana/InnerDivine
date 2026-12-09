/* Standalone encrypted profile storage. No existing practice data is read or modified. */
export const PREFIX='innerdivine.vault.v1.';
const ITERATIONS=600000;
const encoder=new TextEncoder(),decoder=new TextDecoder();
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=a=>btoa(String.fromCharCode(...a));
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function encode(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);}
function id(){return Array.from(bytes(16),x=>x.toString(16).padStart(2,'0')).join('');}
async function derive(passphrase,salt){
 const base=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function validate(record){
 if(!record||record.version!==1||!/^[a-f0-9]{32}$/.test(record.id)||typeof record.name!=='string'||record.name.length>80||record.iterations!==ITERATIONS||typeof record.salt!=='string'||typeof record.iv!=='string'||typeof record.ciphertext!=='string')throw Error('Invalid vault format');
 if(un64(record.salt).length!==16||un64(record.iv).length!==12||un64(record.ciphertext).length<16)throw Error('Invalid vault format');
 return record;
}
function aad(record){return encoder.encode(JSON.stringify([record.version,record.id,record.name,record.iterations,record.salt]));}
async function seal(record,key,data){
 const iv=bytes(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(record)},key,encoder.encode(JSON.stringify(data)));
 return {...record,iv:b64(iv),ciphertext:encode(new Uint8Array(cipher))};
}
async function open(record,key){
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(record.iv),additionalData:aad(record)},key,un64(record.ciphertext));
 const data=JSON.parse(decoder.decode(plain));if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid vault contents');return data;
}

/* IndexedDB backend: encrypted snapshots, atomic compare-and-write. */
export function createVault({databaseName='InnerDivineDB'}={}){
 let current=null,generation=0,queue=Promise.resolve(),dbPromise;const pendingWrites=new Set();
 function db(){return dbPromise??=new Promise((resolve,reject)=>{
  const req=indexedDB.open(databaseName,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('profiles'))req.result.createObjectStore('profiles',{keyPath:'id'});};
  req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();lock();dbPromise=null;};resolve(d);};
  req.onerror=()=>{dbPromise=null;reject(req.error);};
  req.onblocked=()=>{dbPromise=null;reject(Error('Close other InnerDivine tabs and reload.'));};
 });}
 async function read(profile){const d=await db();return new Promise((resolve,reject)=>{const q=d.transaction('profiles').objectStore('profiles').get(profile);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
 async function list(){const d=await db();return new Promise((resolve,reject)=>{const q=d.transaction('profiles').objectStore('profiles').getAll();q.onsuccess=()=>{try{resolve(q.result.map(r=>{validate(r);return {id:r.id,name:r.name};}));}catch(e){reject(e);}};q.onerror=()=>reject(q.error);});}
 async function write(r,previous,epoch){const d=await db();return new Promise((resolve,reject)=>{
  if(epoch!==generation){reject(Error('Profile locked.'));return;}
  const tx=d.transaction('profiles','readwrite'),store=tx.objectStore('profiles');let reason;pendingWrites.add(tx);
  tx.oncomplete=()=>{pendingWrites.delete(tx);resolve();};tx.onabort=()=>{pendingWrites.delete(tx);reject(reason||tx.error||Error('Save failed.'));};tx.onerror=()=>{};
  const q=store.get(r.id);q.onsuccess=()=>{if(epoch!==generation||JSON.stringify(q.result)!==JSON.stringify(previous)){reason=Error('Profile changed or locked. Reopen before retrying.');tx.abort();return;}store.put(r);};
 });}
 function serial(fn){const p=queue.then(fn);queue=p.catch(()=>{});return p;}
 function lock(){generation++;current=null;for(const tx of pendingWrites){try{tx.abort();}catch{}}}
 async function close(){lock();const p=dbPromise;dbPromise=null;if(p){try{(await p).close();}catch{}}}
 async function create(name,passphrase){name=String(name).trim();if(!name||name.length>80)throw Error('Enter a profile name of 1–80 characters.');if(typeof passphrase!=='string'||passphrase.length<10)throw Error('Use at least 10 characters.');lock();const epoch=generation;
 return serial(async()=>{const profile=id(),salt=bytes(16),key=await derive(passphrase,salt),r=await seal({version:1,id:profile,name,iterations:ITERATIONS,salt:b64(salt)},key,{});await open(r,key);await write(r,undefined,epoch);if(epoch!==generation)throw Error('Profile locked.');current={profile,key,record:r,data:{}};return {id:profile,name};});}
 async function unlock(profile,passphrase){lock();const epoch=generation;return serial(async()=>{const r=validate(await read(profile)),key=await derive(passphrase,un64(r.salt));let data;try{data=await open(r,key);}catch{throw Error('Incorrect passphrase or damaged vault.');}if(epoch!==generation)throw Error('Profile locked.');current={profile,key,record:r,data};return {id:profile,name:r.name};});}
 function get(key){if(!current)throw Error('Unlock a profile first.');return structuredClone(current.data[key]);}
 function patch(values){if(!current)return Promise.reject(Error('Unlock a profile first.'));if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(key=>!key||['__proto__','constructor','prototype'].includes(key)))return Promise.reject(Error('Invalid data keys.'));const epoch=generation,copy=structuredClone(values);
 return serial(async()=>{if(epoch!==generation||!current)throw Error('Profile locked.');const s=current,data={...s.data,...copy},r=await seal(s.record,s.key,data);await write(r,s.record,epoch);if(epoch===generation&&current===s){s.record=r;s.data=data;}});}
 function set(key,value){return patch({[key]:value});}
 function backup(){if(!current)throw Error('Unlock a profile first.');return JSON.stringify(current.record,null,2);}
 async function restore(json,passphrase){const epoch=generation;return serial(async()=>{const r=validate(JSON.parse(json)),key=await derive(passphrase,un64(r.salt));await open(r,key);await write(r,undefined,epoch);return {id:r.id,name:r.name};});}
 return Object.freeze({list,create,unlock,lock,close,get,set,patch,backup,restore,active:()=>current?{id:current.profile,name:current.record.name}:null});
}
