import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
import {createVault,PREFIX} from './private-vault.mjs';
function memory(){const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
const passA='test unique phrase alpha 123',passB='test unique phrase beta 456';
test('profile isolation, encrypted storage, locking, authenticated backup and tampering',async()=>{
 const storage=memory(),v=createVault(storage);
 const a=await v.create('A',passA);await v.set('notes',['secret alpha']);
 const original=storage.getItem(PREFIX+a.id);assert.ok(!original.includes('secret alpha'));assert.ok(!original.includes(passA));
 const backup=v.backup();v.lock();assert.throws(()=>v.get('notes'));await assert.rejects(v.set('notes',['bad']));
 const b=await v.create('B',passB);assert.equal(v.get('notes'),undefined);await v.set('notes',['secret beta']);v.lock();
 await assert.rejects(v.unlock(a.id,passB));assert.equal(v.active(),null);
 await v.unlock(a.id,passA);assert.deepEqual(v.get('notes'),['secret alpha']);v.lock();
 await v.unlock(b.id,passB);assert.deepEqual(v.get('notes'),['secret beta']);v.lock();
 const restored=createVault(memory());await assert.rejects(restored.restore(backup,passB));await restored.restore(backup,passA);await restored.unlock(a.id,passA);assert.deepEqual(restored.get('notes'),['secret alpha']);await assert.rejects(restored.restore(backup,passA));
 const corrupt=JSON.parse(original);corrupt.ciphertext=(corrupt.ciphertext[0]==='A'?'B':'A')+corrupt.ciphertext.slice(1);storage.setItem(PREFIX+a.id,JSON.stringify(corrupt));await assert.rejects(v.unlock(a.id,passA));
});
test('fresh IV, stale writer detection, lock during save',async()=>{
 const storage=memory(),v=createVault(storage);const a=await v.create('A',passA);const old=JSON.parse(storage.getItem(PREFIX+a.id));
 await v.set('notes',['one']);const updated=JSON.parse(storage.getItem(PREFIX+a.id));assert.notEqual(old.iv,updated.iv);
 const other=createVault(storage);await other.unlock(a.id,passA);await v.set('notes',['two']);await assert.rejects(other.set('notes',['stale']));
 const pending=v.set('notes',['cancelled']);v.lock();await assert.rejects(pending);await v.unlock(a.id,passA);assert.deepEqual(v.get('notes'),['two']);
});
