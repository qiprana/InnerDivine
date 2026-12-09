/* Reusable browser bridge. Public content remains available; personal writes fail closed. */
(function(){
 const route=location.pathname.split('/').pop()||'index.html';
 let host=null;try{host=window.parent!==window?window.parent.InnerSpaceHost:null;}catch{}
 if(!host){location.replace('space-app.html?view='+encodeURIComponent(route+location.search+location.hash));}
 let api;try{api=host?.attach(document);}catch{}
 let writes=0,viewAdapter=null;
 function fallback(value){return structuredClone(value);}
 function get(key,value){try{return api?api.get(key,value):fallback(value);}catch{return fallback(value);}}
 function active(){return !!api?.active();}
 function show(options){if(api)api.open(options);else location.replace('space-app.html?space=1&view='+encodeURIComponent(route+location.search+location.hash));}
 async function set(key,value){if(!active())throw Error('Open your personal space before saving.');writes++;try{return await api.set(key,value);}finally{writes--;}}
 async function patch(values){if(!active())throw Error('Open your personal space before saving.');writes++;try{return await api.patch(values);}finally{writes--;}}
 // Save intent is captured only from a guest view, never from another unlocked profile.
 function describe(el){if(!el)return null;const card=el.closest('article,.dr-card,.reader-card,.collection-card,.practice-reader,#journeyReader,#exploreReader');return {id:el.id||null,text:(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' '),heading:card?.querySelector('#journeyDayTitle,#exploreTitle,h2,h3')?.textContent?.trim()||null,tag:el.tagName};}
 function fields(){return [...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(x=>x.value&&x.closest('main')&&!x.closest('[hidden]')&&x.getClientRects().length).map(x=>({id:x.id||null,label:x.getAttribute('aria-label'),placeholder:x.placeholder||null,value:x.value}));}
 function capture(el){const tabs=[...document.querySelectorAll('[data-mode][aria-pressed=true],[data-emotion-section][aria-pressed=true]')].map(x=>({mode:x.dataset.mode,emotion:x.dataset.emotionSection}));return {route,action:describe(el),fields:fields(),tabs,view:viewAdapter?.capture?.()??null};}
 function gate(el,reason){if(active())return true;show({reason,opener:el,resume:capture(el)});return false;}
 function restore(){
 const data=api?.takeResume();if(!data||data.route!==route)return;
 for(const t of data.tabs||[]){if(t.mode)document.querySelector('[data-mode="'+CSS.escape(t.mode)+'"]')?.click();if(t.emotion)document.querySelector('[data-emotion-section="'+CSS.escape(t.emotion)+'"]')?.click();}
 if(data.view)viewAdapter?.restore?.(data.view);
 const a=data.action;let match=null;
 if(a){const candidates=[...document.querySelectorAll('button,a,input[type=submit],summary')].filter(x=>!x.closest('[hidden]')&&x.getClientRects().length&&x.tagName===a.tag);const same=x=>{const d=describe(x);return d.text===a.text&&d.heading===a.heading;};if(a.id){const x=document.getElementById(a.id);if(x&&candidates.includes(x)&&same(x))match=x;}else{const found=candidates.filter(same);if(found.length===1)match=found[0];}}
 // Restore text by stable ID or unique accessible label; never replay a save with ambiguous fields.
 const restoreFields=()=>{let ok=true;for(const f of data.fields||[]){const list=[...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(x=>!x.closest('[hidden]')&&x.getClientRects().length);const matches=f.id?list.filter(x=>x.id===f.id):list.filter(x=>f.label?x.getAttribute('aria-label')===f.label:f.placeholder&&x.placeholder===f.placeholder);if(matches.length!==1){ok=false;continue;}matches[0].value=f.value;matches[0].dispatchEvent(new Event('input',{bubbles:true}));}return ok;};
 const ok=restoreFields();
 if(match&&ok&&!/delete|reset|shuffle/i.test(a.text))match.click();
 else if(data.fields?.length){api?.retainResume?.(data);}
 // A mismatched action is never applied to a different affirmation or reflection.
 }
 window.SpaceData=Object.freeze({get,set,patch,active,profile:()=>active()?api.profile:null,open:show,gate,busy:()=>writes>0,registerView:adapter=>{viewAdapter=adapter;},setDraft:value=>api?.setDraft(value),takeDraft:()=>api?.takeDraft()??null,navigate:value=>api?.navigate(value)});
 for(const event of ['pointerdown','keydown','input','touchstart'])document.addEventListener(event,()=>{try{api?.touch();}catch{}},{passive:true});
 // Run after the page's deferred renderers have initialized.
 window.addEventListener('load',()=>{try{restore();if(!active()&&route==='affirmations.html'&&/^#(?:favorites|lists|my|saved|saved-affirmations|savedAffirmations)$/.test(location.hash))show({reason:'revisit your personal space'});}catch{}});
 window.addEventListener('pageshow',e=>{if(e.persisted&&api?.profile&&!active())location.reload();});
})();
