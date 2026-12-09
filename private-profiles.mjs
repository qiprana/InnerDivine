import {createVault,PREFIX} from './private-vault.mjs';
const $=id=>document.getElementById(id);
const vault=createVault();
let chosen=null,busy=false,timer=null;
const status=message=>$('status').textContent=message;
function clearSecrets(){for(const id of ['unlockPass','pass','confirmPass','restorePass','note'])$(id).value='';}
function refresh(){
 const active=vault.active();
 $('locked').hidden=!!active;$('unlocked').hidden=!active;
 if(active){$('activeName').textContent=active.name;$('note').value=vault.get('testReflection')||'';touch();}
 else{clearTimeout(timer);clearSecrets();$('unlockForm').hidden=true;chosen=null;
  $('profiles').replaceChildren();
  for(const profile of vault.list()){const b=document.createElement('button');b.type='button';b.textContent=profile.name;b.addEventListener('click',()=>{chosen=profile.id;$('unlockTitle').textContent='Unlock '+profile.name;$('unlockForm').hidden=false;$('unlockPass').focus();});$('profiles').append(b);}
  if(!$('profiles').children.length)$('profiles').textContent='No local profiles yet.';
 }
}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('innerdivine-vault-lock-v1'):null;
function lock(message='Your space is locked.',broadcast=true){const active=vault.active();vault.lock();clearSecrets();refresh();status(message);if(broadcast&&active)channel?.postMessage({type:'lock',profile:active.id});}
channel?.addEventListener('message',e=>{if(e.data?.type==='lock'&&vault.active()?.id===e.data.profile)lock('Profile locked in another tab.',false);});
function touch(){if(!vault.active())return;clearTimeout(timer);timer=setTimeout(()=>lock('Locked after inactivity.'),300000);}
for(const event of ['pointerdown','keydown','input','touchstart'])document.addEventListener(event,touch,{passive:true});
window.addEventListener('pagehide',()=>lock('Your space is locked.'));
window.addEventListener('pageshow',e=>{if(e.persisted)lock('Your space is locked.');});
window.addEventListener('storage',e=>{if(e.key===null||e.key===PREFIX+vault.active()?.id)lock('Profile storage changed in another tab.',false);else if(!vault.active()&&e.key?.startsWith(PREFIX))refresh();});
async function run(fn){if(busy)return;busy=true;const controls=[...document.querySelectorAll('button,input')];controls.forEach(el=>el.disabled=true);try{await fn();}catch(e){status(e.message||'Operation failed.');}finally{busy=false;controls.forEach(el=>el.disabled=false);for(const id of ['unlockPass','pass','confirmPass','restorePass'])$(id).value='';}}
$('createForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{const pass=$('pass').value;if(pass!==$('confirmPass').value)throw Error('Passphrases do not match.');await vault.create($('name').value,pass);e.target.reset();refresh();status('Profile created.');});});
$('unlockForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!chosen)throw Error('Choose a profile first.');await vault.unlock(chosen,$('unlockPass').value);refresh();status('Profile unlocked.');});});
$('restoreForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{const file=$('backupFile').files[0];if(!file||file.size>10*1024*1024)throw Error('Choose a backup no larger than 10 MB.');await vault.restore(await file.text(),$('restorePass').value);e.target.reset();refresh();status('Backup restored. Select your profile to unlock it.');});});
$('save').addEventListener('click',()=>run(async()=>{await vault.set('testReflection',$('note').value);status('Encrypted reflection saved.');}));
$('lock').addEventListener('click',()=>lock());
$('backup').addEventListener('click',()=>run(async()=>{const blob=new Blob([vault.backup()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='innerdivine-encrypted-'+vault.active().id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Encrypted backup prepared. Keep your original passphrase.');}));
refresh();
if(!globalThis.isSecureContext||!globalThis.crypto?.subtle){status('Encrypted profiles require HTTPS or localhost and a supported browser.');document.querySelectorAll('button,input').forEach(el=>el.disabled=true);}
