import {createSpaceFramework} from './space-framework.mjs';
import {config} from './space-config.mjs';
const $=id=>document.getElementById(id),dialog=$('spaceDialog');
const allowed=new Set(config.routes);
const base=new URL('./',location.href);
function route(value){try{const u=new URL(value||config.defaultRoute,base);if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||!allowed.has(u.pathname.slice(base.pathname.length)))return config.defaultRoute;return u.pathname.slice(base.pathname.length)+u.search+u.hash;}catch{return config.defaultRoute;}}
let current=route(new URLSearchParams(location.search).get('view')),frame=null,resume=null,chosen=null,busy=false,opener=null,noticeTimer=null,leaving=false;
function notice(message){$('notice').textContent=message;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,6000);}
function status(message=''){$('spaceStatus').textContent=message;$('spaceStatus').hidden=!message;}
function syncRoute(){try{current=route(frame.contentWindow.location.href);const u=new URL(location.href);u.searchParams.set('view',current);u.searchParams.delete('space');history.replaceState(null,'',u);document.title=frame.contentDocument.title||'Inner Divine';}catch{}}
function mount(view=current){current=route(view);const next=document.createElement('iframe');next.title=config.appName+' practice';next.allow='autoplay; fullscreen; picture-in-picture';next.allowFullscreen=true;next.src=current;frame=next;$('app').replaceChildren(next);next.addEventListener('load',()=>{if(frame!==next)return;syncRoute();try{next.contentWindow.addEventListener('hashchange',syncRoute);}catch{}});}
function clearInputs(){for(const id of ['newPass','confirmPass','unlockPass','backupPass']){$(id).value='';$(id).type='password';}document.querySelectorAll('[data-show]').forEach(x=>x.checked=false);}
function step(id){for(const name of ['choose','create','unlock','account'])$(name).hidden=name!==id;$('backupProfile').hidden=!space.active();clearInputs();}
const space=createSpaceFramework({databaseName:config.databaseName,defaultMinutes:config.defaultMinutes,onLock(message){resume=null;if(leaving)return;syncRoute();mount();notice(message);if(dialog.open){status(message);showChoose().catch(e=>status(e.message));}},onChange(){}});
async function showChoose(){step('choose');const host=$('profileChoices');host.replaceChildren();const rows=await space.list();if($('choose').hidden)return;if(!rows.length){const p=document.createElement('p');p.textContent='No personal spaces on this device yet.';host.append(p);}for(const profile of rows){const b=document.createElement('button'),initial=document.createElement('span'),name=document.createElement('span');b.type='button';b.className='profile-choice';initial.className='initial';initial.textContent=Array.from(profile.name)[0]?.toUpperCase()||'•';name.textContent=profile.name;b.append(initial,name);b.onclick=()=>{chosen=profile.id;step('unlock');$('welcomeName').textContent='Welcome, '+profile.name;$('unlockPass').focus();};host.append(b);}}
async function showAccount(){step('account');$('accountName').textContent='Welcome, '+space.active().name;$('idleMinutes').value=String(space.minutes());}
function open(options={}){if(busy)return;opener=options.opener||null;status('');$('spaceIntro').textContent=options.reason?'Open your personal space to '+options.reason+'.':'A personal space for your journey within.';$('privacy').open=!!options.privacy;if(options.resume&&!space.active())resume=structuredClone(options.resume);if(!dialog.open)dialog.showModal();(space.active()?showAccount():showChoose()).catch(e=>status(e.message));updateStorage();}
function close(){if(busy)return;dialog.close();}
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
dialog.addEventListener('close',()=>{clearInputs();if(!space.active())resume=null;try{opener?.focus();}catch{}opener=null;});
$('spaceClose').onclick=close;$('chooseGuest').onclick=close;$('resume').onclick=close;
$('newProfile').onclick=()=>{step('create');$('profileName').focus();};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>showChoose().catch(e=>status(e.message)));
document.querySelectorAll('[data-show]').forEach(b=>b.onchange=()=>b.dataset.show.split(',').forEach(id=>$(id).type=b.checked?'text':'password'));
async function run(fn){if(busy)return;busy=true;const controls=[...dialog.querySelectorAll('button,input,select')];controls.forEach(x=>x.disabled=true);try{await fn();}catch(e){status(e.name==='QuotaExceededError'?'Storage is full. Nothing new was saved. Free space or make a backup and try again.':e.message||'Could not complete this action.');}finally{busy=false;controls.forEach(x=>x.disabled=false);clearInputs();updateStorage();}}
function finishOpen(){syncRoute();mount();dialog.close();notice('Your personal space is open. Continue your practice.');}
$('create').onsubmit=e=>{e.preventDefault();run(async()=>{if($('newPass').value!==$('confirmPass').value)throw Error('Passphrases do not match.');await space.create($('profileName').value,$('newPass').value);e.target.reset();finishOpen();});};
$('unlock').onsubmit=e=>{e.preventDefault();run(async()=>{await space.unlock(chosen,$('unlockPass').value);finishOpen();});};
$('switchProfile').onclick=()=>{if(!confirm('Switch personal space? Unsaved writing in this space will be cleared.'))return;space.lock('Choose another personal space.');showChoose().catch(e=>status(e.message));};
$('lockProfile').onclick=()=>{if(!confirm('Lock your personal space? Save any unfinished writing first.'))return;space.lock();dialog.close();};
$('idleMinutes').onchange=()=>run(async()=>{await space.setTimeoutMinutes(Number($('idleMinutes').value));status('Lock preference saved.');});
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('backupProfile').onclick=()=>run(async()=>{if(!space.checkExpiry())throw Error('Open your space first.');download(space.backup(),'innerdivine-space-'+new Date().toISOString().slice(0,10)+'.json');status('Encrypted backup prepared. Keep the original passphrase.');});
$('restore').onsubmit=e=>{e.preventDefault();run(async()=>{const file=$('backupFile').files[0];if(!file||file.size>50*1024*1024)throw Error('Choose a backup up to 50 MB.');await space.restore(await file.text(),$('backupPass').value);e.target.reset();if(!space.active())await showChoose();status('Backup restored. Choose the restored profile to open it.');});};
function format(n){if(!Number.isFinite(n))return 'Unavailable';const i=Math.min(4,Math.floor(Math.log(Math.max(1,n))/Math.log(1024)));return (n/1024**i).toFixed(i?1:0)+' '+['B','KB','MB','GB','TB'][i];}
async function updateStorage(){try{const e=await navigator.storage?.estimate?.();$('usage').textContent=format(e?.usage);$('quota').textContent=format(e?.quota);const p=await navigator.storage?.persisted?.();$('persistent').textContent=p===true?'Granted':p===false?'Not granted':'Unavailable';}catch{$('persistent').textContent='Unavailable';}}
$('requestPersistence').onclick=()=>run(async()=>{if(!navigator.storage?.persist)throw Error('Not supported by this browser.');status(await navigator.storage.persist()?'Persistent storage granted. Keep backups too.':'The browser did not grant persistence. Keep backups.');});
window.InnerSpaceHost=Object.freeze({attach(doc){
 if(!frame||frame.contentDocument!==doc)throw Error('Unrecognized practice view.');
 const attachedFrame=frame,session=space.session();
 function assertFrame(){if(frame!==attachedFrame||frame.contentDocument!==doc)throw Error('Practice view closed.');}
 return Object.freeze({profile:session.profile,active(){try{assertFrame();return session.valid();}catch{return false;}},
 get(key,fallback){assertFrame();return session.get(key,fallback);},async set(key,value){assertFrame();await session.set(key,value);},async patch(values){assertFrame();await session.patch(values);},
 open(options){assertFrame();open(options);},touch(){assertFrame();if(session.valid())space.touch();},
 setDraft(value){assertFrame();session.setDraft(value);},takeDraft(){assertFrame();return session.valid()?session.takeDraft():null;},
 takeResume(){assertFrame();if(!session.valid())return null;const value=resume;resume=null;return value;},
 retainResume(data){assertFrame();if(session.valid()){resume=structuredClone(data);notice('Your space is open. Some writing could not be placed automatically; use the recovered draft below.');dialog.querySelector('#recoveredDraft')?.remove();const box=document.createElement('section');box.id='recoveredDraft';const h=document.createElement('h2');h.textContent='Recovered writing';box.append(h);for(const f of data.fields||[]){const p=document.createElement('p');p.textContent=f.label||f.placeholder||f.id||'Your writing';const t=document.createElement('textarea');t.readOnly=true;t.value=f.value;t.rows=4;box.append(p,t);}dialog.querySelector('.space-content').append(box);open({});}},
 navigate(value){assertFrame();mount(route(value));}
 });
}});
for(const event of ['pointerdown','keydown','input','touchstart'])document.addEventListener(event,()=>{if(space.checkExpiry())space.touch();},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)space.checkExpiry();});
window.addEventListener('pagehide',()=>{leaving=true;space.lock('',false);});
window.addEventListener('pageshow',e=>{if(e.persisted){leaving=false;resume=null;mount();}});
const launchSpace=new URLSearchParams(location.search).get('space');mount();if(launchSpace)open({privacy:launchSpace==='data'});
