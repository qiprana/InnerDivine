import {createVault} from './private-indexed-vault.mjs';
const $=id=>document.getElementById(id);
const vault=createVault();
let chosen=null,busy=false,timer=null,lastActivity=Date.now();
const status=message=>$('status').textContent=message;
function clearSecrets(){for(const id of ['unlockPass','pass','confirmPass','restorePass','note'])$(id).value='';document.querySelectorAll('[data-show]').forEach(el=>{el.checked=false;el.dataset.show.split(',').forEach(id=>$(id).type='password');});}
function showStep(step){$('welcome').hidden=step!=='welcome';$('createForm').hidden=step!=='create';$('unlockForm').hidden=step!=='unlock';}
let refreshId=0;
async function refresh(){const token=++refreshId;
 const active=vault.active();
 $('locked').hidden=!!active;$('unlocked').hidden=!active;$('backup').hidden=!active;
 if(active){$('activeName').textContent='Welcome, '+active.name; $('timeout').value=String(vault.get('lockMinutes')||15);$('note').value=vault.get('testReflection')||'';touch();}
 else{clearTimeout(timer);clearSecrets();showStep('welcome');chosen=null;
  $('profiles').replaceChildren();
  const profiles=await vault.list();if(token!==refreshId)return;
  for(const profile of profiles){const b=document.createElement('button');b.type='button';b.className='profile-choice';const initial=document.createElement('span');initial.className='profile-initial';initial.textContent=Array.from(profile.name)[0]?.toUpperCase()||'•';const name=document.createElement('span');name.textContent=profile.name;b.append(initial,name);b.addEventListener('click',()=>{chosen=profile.id;$('unlockTitle').textContent='Welcome, '+profile.name;showStep('unlock');$('unlockPass').focus();});$('profiles').append(b);}
  if(!$('profiles').children.length)$('profiles').textContent='No local profiles yet.';
 }
}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('innerdivine-vault-lock-v1'):null;
function lock(message='Your space is locked.',broadcast=true){const active=vault.active();vault.lock();clearSecrets();refresh().catch(e=>status(e.message));status(message);if(broadcast&&active)channel?.postMessage({type:'lock',profile:active.id});}
channel?.addEventListener('message',e=>{if(e.data?.type==='lock'&&vault.active()?.id===e.data.profile)lock('Profile locked in another tab.',false);});
function touch(){if(!vault.active())return;lastActivity=Date.now();clearTimeout(timer);timer=setTimeout(()=>lock('Your space has been locked after inactivity.'),Number($('timeout').value)*60000);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vault.active()&&Date.now()-lastActivity>=Number($('timeout').value)*60000)lock('Your space has been locked after inactivity.');});
for(const event of ['pointerdown','keydown','input','touchstart'])document.addEventListener(event,touch,{passive:true});
window.addEventListener('pagehide',()=>lock('Your space is locked.'));
window.addEventListener('pageshow',e=>{if(e.persisted)lock('Your space is locked.');});
channel?.addEventListener('message',e=>{if(e.data?.type==='changed'){if(vault.active()?.id===e.data.profile)lock('Profile changed in another tab. Reopen to continue.',false);else if(!vault.active())refresh().catch(e=>status(e.message));updateStorage();}});
async function run(fn){if(busy)return;busy=true;const controls=[...document.querySelectorAll('button,input')];controls.forEach(el=>{if(el.id!=='lock')el.disabled=true;});try{await fn();}catch(e){status(e.name==='QuotaExceededError'?'Storage is full. Your previous data is safe; this change was not saved. Keep this page open and free some storage before retrying.':e.message||'Operation failed.');}finally{busy=false;updateStorage();controls.forEach(el=>el.disabled=false);for(const id of ['unlockPass','pass','confirmPass','restorePass'])$(id).value='';}}
$('createForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{const pass=$('pass').value;if(pass!==$('confirmPass').value)throw Error('Passphrases do not match.');await vault.create($('name').value,pass);e.target.reset();await refresh();channel?.postMessage({type:'changed',profile:vault.active()?.id});status('Your space is ready.');});});
$('unlockForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!chosen)throw Error('Choose a profile first.');await vault.unlock(chosen,$('unlockPass').value);await refresh();status('Your space is open.');});});
$('restoreForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{const file=$('backupFile').files[0];if(!file||file.size>10*1024*1024)throw Error('Choose a backup no larger than 10 MB.');const restored=await vault.restore(await file.text(),$('restorePass').value);e.target.reset();if(!vault.active())await refresh();channel?.postMessage({type:'changed',profile:restored.id});status('Backup restored as a separate profile. Lock your current space to select it if needed.');});});
$('save').addEventListener('click',()=>run(async()=>{const profile=vault.active()?.id;await vault.set('testReflection',$('note').value);channel?.postMessage({type:'changed',profile});status('Your reflection has been saved.');}));
$('lock').addEventListener('click',()=>{if($('note').value!==(vault.get('testReflection')||'')&&!confirm('Your reflection has not been saved. Lock anyway?'))return;lock();});
$('backup').addEventListener('click',()=>run(async()=>{const blob=new Blob([vault.backup()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='innerdivine-encrypted-'+vault.active().id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Encrypted backup prepared. Keep your original passphrase.');}));
refresh().catch(e=>status(e.message));updateStorage();
if(!globalThis.isSecureContext||!globalThis.crypto?.subtle){status('Encrypted profiles require HTTPS or localhost and a supported browser.');document.querySelectorAll('button,input').forEach(el=>el.disabled=true);}

function formatBytes(n){if(!Number.isFinite(n))return 'Unavailable';const units=['B','KB','MB','GB','TB'];const i=Math.min(4,Math.floor(Math.log(Math.max(1,n))/Math.log(1024)));return (n/1024**i).toFixed(i?1:0)+' '+units[i];}
async function updateStorage(){try{const info=await navigator.storage?.estimate?.();$('usage').textContent=formatBytes(info?.usage);$('quota').textContent=formatBytes(info?.quota);const p=await navigator.storage?.persisted?.();$('persistent').textContent=p===true?'Granted':p===false?'Not granted (best effort)':'Unavailable';$('count').textContent=String((await vault.list()).length);}catch(e){$('count').textContent='Unavailable';}}
$('persist').addEventListener('click',()=>run(async()=>{if(!navigator.storage?.persist)throw Error('This browser does not support requesting persistent storage.');const granted=await navigator.storage.persist();status(granted?'Persistent storage granted. Backups are still recommended.':'The browser did not grant persistent storage. Keep regular backups.');}));

$('createOpen').addEventListener('click',()=>{showStep('create');$('name').focus();});
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{clearSecrets();chosen=null;showStep('welcome');$('createOpen').focus();}));
document.querySelectorAll('[data-show]').forEach(el=>el.addEventListener('change',()=>el.dataset.show.split(',').forEach(id=>$(id).type=el.checked?'text':'password')));
$('dataLink').addEventListener('click',()=>{$('data').open=true;});
$('timeout').addEventListener('change',()=>run(async()=>{await vault.set('lockMinutes',Number($('timeout').value));touch();status('Lock preference saved.');}));

if(window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1'){
 for(const a of document.querySelectorAll('a[href="index.html"]'))a.addEventListener('click',e=>{e.preventDefault();window.parent.postMessage({type:'innerdivine-close-space'},location.origin);});
}
if(location.hash==='#data')$('data').open=true;
