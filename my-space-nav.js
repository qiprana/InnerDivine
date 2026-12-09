/* Optional profile navigation. This stage does not attach legacy practice data to a profile. */
const dialog=document.createElement('dialog');
dialog.className='my-space-dialog';
dialog.setAttribute('aria-label','My Space');
dialog.innerHTML='<div class="space-dialog-top"><button type="button" class="space-dialog-close" aria-label="Close My Space">Close ×</button></div><iframe title="My Space profile controls" src="about:blank"></iframe>';
document.body.append(dialog);
const frame=dialog.querySelector('iframe');
let opener;
function openSpace(trigger,section=''){
 opener=trigger;frame.src='private-profiles.html?embedded=1'+section;
 if(!dialog.open)dialog.showModal();
}
function closeSpace(){if(dialog.open)dialog.close();}
dialog.querySelector('button').addEventListener('click',closeSpace);
dialog.addEventListener('close',()=>{frame.src='about:blank';opener?.focus();});
window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.type==='innerdivine-close-space')closeSpace();});
for(const nav of document.querySelectorAll('nav.site-nav')){
 const button=document.createElement('button');button.type='button';button.className='my-space-trigger';button.textContent='My Space';button.setAttribute('aria-haspopup','dialog');
 button.addEventListener('click',()=>openSpace(button));nav.append(button);
}
