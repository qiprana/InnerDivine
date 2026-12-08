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
export function createVault(storage=localStorage){
 let current=null,queue=Promise.resolve(),generation=0;
 const slot=profile=>PREFIX+profile;
 function record(profile){return validate(JSON.parse(storage.getItem(slot(profile))||'null'));}
 function list(){const result=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(PREFIX)){try{const r=validate(JSON.parse(storage.getItem(k)));if(k===slot(r.id))result.push({id:r.id,name:r.name});}catch{}}}return result;}
 function serial(fn){const p=queue.then(fn);queue=p.catch(()=>{});return p;}
 function lock(){generation++;current=null;}
 async function create(name,passphrase){
  name=String(name).trim();if(!name||name.length>80)throw Error('Enter a profile name of 1–80 characters.');
  if(typeof passphrase!=='string'||passphrase.length<14)throw Error('Use a passphrase of at least 14 characters.');
  lock();const epoch=generation;
  return serial(async()=>{const profile=id(),salt=bytes(16),key=await derive(passphrase,salt),r=await seal({version:1,id:profile,name,iterations:ITERATIONS,salt:b64(salt)},key,{});
   if(epoch!==generation)throw Error('Profile operation cancelled.');
   if(storage.getItem(slot(profile))!==null)throw Error('Profile already exists.');
   storage.setItem(slot(profile),JSON.stringify(r));await open(r,key);
   if(epoch!==generation)throw Error('Profile locked.');
   current={profile,key,record:r,data:{}};return {id:profile,name};});
 }
 async function unlock(profile,passphrase){
  lock();const epoch=generation;
  return serial(async()=>{const r=record(profile),key=await derive(passphrase,un64(r.salt));let data;
   try{data=await open(r,key);}catch{throw Error('Incorrect passphrase or damaged vault.');}
   if(epoch!==generation)throw Error('Profile operation cancelled.');
   current={profile,key,record:r,data};return {id:profile,name:r.name};});
 }
 function get(key){if(!current)throw Error('Unlock a profile first.');return structuredClone(current.data[key]);}
 function set(key,value){
  if(!current) return Promise.reject(Error('Unlock a profile first.'));
  if(typeof key!=='string'||!key||key==='__proto__'||key==='constructor'||key==='prototype')return Promise.reject(Error('Invalid data key.'));
  const epoch=generation,copy=structuredClone(value);
  return serial(async()=>{if(epoch!==generation||!current)throw Error('Profile locked.');
   const session=current,data={...session.data,[key]:copy},r=await seal(session.record,session.key,data);
   if(epoch!==generation||current!==session)throw Error('Profile locked before saving.');
   if(storage.getItem(slot(session.profile))!==JSON.stringify(session.record))throw Error('Vault changed in another tab; lock and reopen before saving.');
   storage.setItem(slot(session.profile),JSON.stringify(r));session.record=r;session.data=data;
  });
 }
 function backup(){if(!current)throw Error('Unlock a profile first.');return JSON.stringify(current.record,null,2);}
 async function restore(json,passphrase){
  lock();const epoch=generation;
  return serial(async()=>{const r=validate(JSON.parse(json)),key=await derive(passphrase,un64(r.salt));await open(r,key);
   if(epoch!==generation)throw Error('Restore cancelled.');
   if(storage.getItem(slot(r.id))!==null)throw Error('A profile with this ID already exists. Restore does not overwrite existing profiles.');
   storage.setItem(slot(r.id),JSON.stringify(r));return {id:r.id,name:r.name};});
 }
 return Object.freeze({list,create,unlock,lock,get,set,backup,restore,active:()=>current?{id:current.profile,name:current.record.name}:null});
}
