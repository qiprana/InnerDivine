import {createVault} from '../private-indexed-vault.mjs';
const result=document.getElementById('results');
const dbName='InnerDivine-test-'+crypto.randomUUID();
const a=createVault({databaseName:dbName}),b=createVault({databaseName:dbName});
const pass='sample-test-passphrase',other='another-test-passphrase';
let failed=0,passed=0,first,second,backup;
const assert=(value,message)=>{if(!value)throw Error(message||'Assertion failed');};
async function reject(fn){let caught=false;try{await fn();}catch{caught=true;}assert(caught,'Expected rejection');}
async function test(name,fn){try{await fn();passed++;result.textContent+='PASS '+name+'\n';}catch(e){failed++;result.textContent+='FAIL '+name+': '+e.message+'\n';}}
try{
 await test('Minimum passphrase length',()=>reject(()=>a.create('Test','short')));
 await test('Create and commit first profile',async()=>{first=await a.create('Sample A',pass);await a.set('notes',['sample private A']);backup=a.backup();assert(a.get('notes')[0]==='sample private A');});
 await test('Ciphertext does not contain sample plaintext',()=>{assert(!backup.includes('sample private A'));});
 await test('Create second profile with isolated data',async()=>{second=await a.create('Sample B',other);assert(a.get('notes')===undefined);await a.set('notes',['sample B']);assert((await a.list()).length===2);});
 await test('Wrong passphrase and locked reads rejected',async()=>{await reject(()=>a.unlock(first.id,other));assert(!a.active());await reject(()=>a.get('notes'));});
 await test('Reopen and read committed data from another connection',async()=>{await b.unlock(first.id,pass);assert(b.get('notes')[0]==='sample private A');await a.unlock(first.id,pass);});
 await test('Fresh IV for each write',async()=>{const old=JSON.parse(a.backup()).iv;await a.set('notes',['updated A']);assert(JSON.parse(a.backup()).iv!==old);});
 await test('Stale writer rejected atomically',async()=>{await reject(()=>b.set('notes',['stale']));await b.unlock(first.id,pass);assert(b.get('notes')[0]==='updated A');});
 await test('Lock cancels pending save',async()=>{const p=a.set('notes',['cancelled']);a.lock();await reject(()=>p);await a.unlock(first.id,pass);assert(a.get('notes')[0]==='updated A');});
 await test('Duplicate restore cannot overwrite',()=>reject(()=>a.restore(backup,pass)));
 await test('Tampered ciphertext rejected',async()=>{const r=JSON.parse(backup);r.ciphertext=(r.ciphertext[0]==='A'?'B':'A')+r.ciphertext.slice(1);await reject(()=>a.restore(JSON.stringify(r),pass));});
 await test('Portable restore into separate database',async()=>{const c=createVault({databaseName:dbName+'-restore'});try{await c.restore(backup,pass);await c.unlock(first.id,pass);assert(c.get('notes')[0]==='sample private A');}finally{await c.close();await remove(dbName+'-restore');}});
 await test('Close and reopen persists both profiles',async()=>{await a.close();assert((await a.list()).length===2);await a.unlock(second.id,other);assert(a.get('notes')[0]==='sample B');});
}finally{await a.close();await b.close();await remove(dbName);}
function remove(name){return new Promise((resolve,reject)=>{const q=indexedDB.deleteDatabase(name);q.onsuccess=resolve;q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Test cleanup blocked'));});}
result.textContent+='\n'+passed+' passed, '+failed+' failed';
document.body.dataset.testStatus=failed?'failed':'passed';
