/* InnerDivine adapter: optional My Space navigation and personal-action gates. */
(function(){
const data=window.SpaceData;if(!data)return;
for(const nav of document.querySelectorAll('nav.site-nav')){
 const button=document.createElement('button');button.type='button';button.className='my-space-trigger';button.textContent=data.profile()?.name||'My Space';button.setAttribute('aria-label',data.active()?'My Space: '+data.profile().name:'My Space');button.setAttribute('aria-haspopup','dialog');
 button.addEventListener('click',()=>data.open({opener:button}));nav.append(button);
}
function label(el){return (el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' ');}
function privacy(el){return el.matches('#siteBackupOpen,#footerPrivacyOpen,#practiceExport,[data-pa-download-json],[data-pa-download]')||(el.tagName==='A'&&/#backup$/.test(el.getAttribute('href')||''));}
function reason(el){const text=label(el),href=el.getAttribute('href')||'';
 if(el.matches('#exploreFavoritesButton,[data-card-fav],[data-personal-favorite]')||/\bfavorites?\b/i.test(text)||/#favorites$/.test(href))return 'save or revisit your favorites';
 if(el.matches('#exploreListsButton')||/^\+?\s*(my )?lists?$/i.test(text)||/#lists$/.test(href))return 'keep your personal lists';
 if(el.matches('[data-card-note],[data-personal-reflect],#journeyReflect,#exploreReflect')||/^(?:✎\s*)?(?:my )?reflect(?:ion)?$/i.test(text)||/^save (?:reflection|changes)$/i.test(text))return 'keep your reflections';
 if(el.matches('#emSave,#emCreateAffirmation')||/^save (?:check-in|emotional reflection)$/i.test(text))return 'keep your emotional journey';
 if(el.matches('#journeyComplete,#journeyShuffle,#journeyReset,#journeyCollectionShuffle,#journeyCollectionReset,#exploreComplete,[data-card-practiced],[data-personal-practiced]')||/mark practiced|day complete|practiced today/i.test(text))return 'keep track of your practice';
 if(el.matches('[data-mode=write],[data-emotion-section=history]')||/^my (?:affirmations|emotional journey)$/i.test(text))return 'revisit your personal journey';
 if(el.closest('#practiceHistory')&&el.tagName==='SUMMARY')return 'revisit your practice history';
 return null;
}
document.addEventListener('click',event=>{
 const el=event.target.closest?.('button,a,input[type=submit],summary');if(!el||el.classList.contains('my-space-trigger'))return;
 if(privacy(el)){event.preventDefault();event.stopImmediatePropagation();data.open({privacy:true,opener:el});return;}
 const why=reason(el);
 if(why&&!data.active()){event.preventDefault();event.stopImmediatePropagation();data.gate(el,why);return;}
 if(data.busy?.()&&(why||el.closest('form,.reflection-editor-actions,.dr-actions,.personalized-item-actions,.reader-action-row,.favorite-editor'))){event.preventDefault();event.stopImmediatePropagation();}
},true);
document.addEventListener('submit',event=>{
 const form=event.target;if(!form.matches('[data-pa-form],#drPromptForm,.favorite-manager-create'))return;
 if(!data.active()){event.preventDefault();event.stopImmediatePropagation();data.gate(event.submitter||form.querySelector('button[type=submit],button:not([type])'),'save your personal writing');}
 else if(data.busy?.()){event.preventDefault();event.stopImmediatePropagation();}
},true);
})();
