(function(){
'use strict';
const questions=[
['Beyond My Roles','Who am I when I set aside all my titles, roles, and responsibilities?'],
['Self-Compassion','Am I extending to myself the same compassion that I offer others?'],
['Listening to My Soul','What does my soul need that my busy mind has been overlooking?'],
['Letting Go','What am I carrying that I no longer need to carry?'],
['Fulfillment Beyond Achievement','Can I experience fulfillment without constantly accomplishing something?'],
['Living My Inner Truth','Am I living from my inner truth or from the expectations of others?'],
['Peace Within','What would it mean to be completely at peace with myself?']];
const key='innerDivineNotesV1';
const $=id=>document.getElementById(id);
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
const items=questions.map(([title,question])=>({title,question,id:'contemplation-'+hash(question)}));
let selected=0,view='panel',mode='journey',journeyDay=0,journeyView='panel',collection='deep';const drafts=new Map();
function read(){const raw=localStorage.getItem(key);const data=raw?JSON.parse(raw):[];if(!Array.isArray(data))throw Error('Invalid notes');return data;}
function write(fn){const next=fn(read());localStorage.setItem(key,JSON.stringify(next));}
function button(text,fn,primary=false){const b=node('button','dr-action'+(primary?' dr-primary':''),text);b.type='button';b.addEventListener('click',fn);return b;}
function entry(n,item,refresh,onEdit){const el=node('article','dr-entry');el.append(node('time','',new Date(n.updatedAt||n.createdAt).toLocaleString()),node('p','',n.text));el.append(button('Edit',()=>onEdit(n)),button('Delete',()=>{if(!confirm('Delete this reflection?'))return;try{write(all=>all.filter(x=>x.id!==n.id));refresh();if(mode==='journey')updateJourneyProgress();}catch(e){alert('Could not save changes. Your existing data has not been cleared.');}}));return el;}
function card(item,open=false){const el=node('article','dr-card'),om=node('div','dr-om','ॐ');om.setAttribute('aria-hidden','true');el.append(om,node('h2','',item.title),node('p','dr-cue','Center · Breathe · Observe · Acknowledge · Contemplate · Journal'),node('p','dr-question',item.question),node('p','dr-intention','Pause. Explore. Discover.'));
if(items.some(q=>q.id===item.id)&&mode==='explore')el.querySelector('h2').before(node('p','dr-card-tag','Deeper Reflections'));
const actions=node('div','dr-actions'),editor=node('div','dr-editor'),field=node('textarea'),status=node('p','dr-status'),entries=node('div');let editing=null;editor.hidden=!open;field.placeholder='Allow your thoughts to unfold without judgment...';field.maxLength=10000;field.setAttribute('aria-label','My reflection on '+item.title);field.value=drafts.get(item.id)||'';field.addEventListener('input',()=>drafts.set(item.id,field.value));status.setAttribute('role','status');const reflect=button(open?'Close reflection':'My Reflection',()=>{editor.hidden=!editor.hidden;reflect.textContent=editor.hidden?'My Reflection':'Close reflection';reflect.setAttribute('aria-expanded',String(!editor.hidden));});reflect.setAttribute('aria-expanded',String(open));reflect.classList.add('dr-primary');actions.append(reflect);el.append(actions,editor);
const save=button('Save reflection',()=>{const value=field.value.trim();if(!value){status.textContent='Write a reflection first.';return;}try{const now=new Date().toISOString();write(all=>editing?all.map(x=>x.id===editing?{...x,text:value,updatedAt:now}:x):[...all,{id:crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36),affirmationId:item.id,text:value,createdAt:now,updatedAt:now}]);editing=null;field.value='';drafts.delete(item.id);save.textContent='Save reflection';cancel.hidden=true;status.textContent='Saved privately on this device.';refresh();if(mode==='journey')updateJourneyProgress();setTimeout(()=>{if(status.textContent==='Saved privately on this device.')status.textContent='';},4500);}catch(e){status.textContent='Could not save. Check browser storage.';}},true);
const cancel=button('Cancel edit',()=>{editing=null;field.value='';drafts.delete(item.id);save.textContent='Save reflection';cancel.hidden=true;});cancel.hidden=true;
function refresh(){entries.replaceChildren();try{read().filter(x=>x.affirmationId===item.id&&x.kind!=='reflection-prompt').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).forEach(n=>entries.append(entry(n,item,refresh,note=>{editing=note.id;field.value=note.text;save.textContent='Save changes';cancel.hidden=false;field.focus();})));}catch(e){entries.append(node('p','','Could not read saved reflections.'));}}
const row=node('div','dr-actions');row.append(save,cancel);editor.append(field,row,status,entries);refresh();return el;}
const journalQuestions=[
['Noticing Today','What am I noticing within myself today?'],
['A Moment of Connection','When did I feel connected to myself, another person, or nature today?'],
['Listening Within','What feeling or thought needs my attention today?'],
['A Helpful Choice','What choice today brought me closer to the way I wish to live?'],
['Making Space','What can I gently make space for in my life today?'],
['Learning Through Experience','What did today teach me about myself?'],
['Living with Awareness','What awareness would I like to carry into tomorrow?']];
const dailyItems=journalQuestions.map(([title,question])=>({title,question,id:'journal-'+hash(question)}));
function todayIndex(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%dailyItems.length;}
function customItems(){const all=read();const map=new Map();all.filter(n=>n.kind==='reflection-prompt'&&typeof n.question==='string').forEach(n=>map.set(n.affirmationId,{id:n.affirmationId,title:n.title||'My journal prompt',question:n.question}));return [...map.values()];}
function updateJourneyProgress(){
 let all=[];try{all=read();}catch(e){}
 const done=items.filter(item=>all.some(n=>n.affirmationId===item.id&&n.kind!=='reflection-prompt')).length;
 const label=done+' of '+items.length+' days complete';
 $('drJourneyProgress').textContent=label;$('drJourneyCount').textContent=label;
 $('drProgressTrack').setAttribute('aria-valuenow',String(done));$('drProgressFill').style.width=(done/items.length*100)+'%';
 [...$('drJourneyTitles').children].forEach((b,i)=>{b.textContent=items[i].title+(all.some(n=>n.affirmationId===items[i].id&&n.kind!=='reflection-prompt')?' ✓':'');});
}
function journeyCard(item,i,withNavigation=false){
 const panel=card(item);const heading=panel.querySelector('h2');const label=node('p','dr-card-tag','Deeper Reflections · Day '+(i+1)+' of '+items.length);heading.before(label);
 if(withNavigation){
  const next=button('Next Day →',()=>{journeyDay++;renderJourney();});next.disabled=i===items.length-1;next.classList.add('dr-next');panel.insertBefore(next,heading.nextSibling);
  const foot=node('div','dr-journey-nav');const prev=button('← Previous Day',()=>{journeyDay--;renderJourney();});prev.disabled=i===0;foot.append(prev);panel.append(foot);
 }
 return panel;
}
function renderJourney(){
 const host=$('drJourneyTitles'),reader=$('drJourneyReader'),cards=$('drJourneyCards');host.replaceChildren();
 document.querySelectorAll('[data-journey-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.journeyView===journeyView)));
 $('drJourneyWorkspace').hidden=journeyView!=='panel';cards.hidden=journeyView==='panel';
 items.forEach((item,i)=>{const b=button(item.title,()=>{journeyDay=i;renderJourney();$('drJourneyRail').classList.remove('dr-open');$('drJourneyToggle').setAttribute('aria-expanded','false');});b.className='dr-title';b.setAttribute('aria-current',String(i===journeyDay));host.append(b);});
 if(journeyView==='panel'){reader.replaceChildren(journeyCard(items[journeyDay],journeyDay,true));cards.replaceChildren();}else{cards.dataset.view=journeyView;cards.replaceChildren(...items.map((item,i)=>journeyCard(item,i)));}
 updateJourneyProgress();
}
$('drJourneyToggle').addEventListener('click',()=>{const open=$('drJourneyRail').classList.toggle('dr-open');$('drJourneyToggle').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('[data-journey-view]').forEach(b=>b.addEventListener('click',()=>{journeyView=b.dataset.journeyView;renderJourney();}));
const promptCollections=[
 ['Self-awareness',[
 ['Knowing Myself','What do I notice about myself when I have a moment of quiet?'],
 ['Inner Truth','Where do my choices reflect what truly matters to me?'],
 ['My Inner Voice','What am I telling myself today, and how does it affect the way I live?']]],
 ['Emotions',[
 ['Acknowledging Feelings','What feelings are present today, and can I acknowledge them without judging them?'],
 ['Listening to My Emotions','What experience, thought or need might be connected with what I am feeling?'],
 ['A Thoughtful Response','How would I like to respond to a feeling I experienced today?']]],
 ['Gratitude & Joy',[
 ['A Moment of Appreciation','What small moment brought me joy or appreciation today?'],
 ['Receiving with Gratitude','What have I received today that I may have overlooked?'],
 ['Sharing Joy','How can I share a little of the joy I experienced with someone else?']]],
 ['Relationships',[
 ['Feeling Connected','When did I feel truly heard or connected with someone today?'],
 ['Listening with Care','How can I listen more openly to someone whose perspective differs from mine?'],
 ['Honoring Boundaries','What boundary would help me care for myself and others with respect?']]],
 ['Purpose & Growth',[
 ['A Meaningful Step','What small action would bring me closer to the way I wish to live?'],
 ['Learning Today','What did a challenge teach me about myself?'],
 ['Living My Values','Which quality would I like to bring into my choices tomorrow?']]],
 ['Inner Peace',[
 ['Making Space','What am I carrying that I can gently set aside for now?'],
 ['Returning to the Present','What helps me return to the present when my mind feels busy?'],
 ['Acceptance','What can I acknowledge as it is, even if I wish it were different?']]],
 ['Divine Connection',[
 ['Divine Within','When did I recognize something sacred or meaningful within myself today?'],
 ['Divine Around Us','Where did I notice beauty, kindness or interconnectedness in the world around me?'],
 ['Living with Awareness','How can my thoughts, words and actions express the connection I feel with life?']]],
 ['Health & Well-being',[
 ['Listening to My Body','What is my body asking me to notice today?'],
 ['Nourishing Myself','What would help me care for my body, mind and inner life today?'],
 ['Rest and Renewal','What gives me a sense of renewal, and how can I make space for it?']]]
];
const generatedItems=promptCollections.flatMap(([category,rows])=>rows.map(([title,question])=>({title,question,category,id:'journal-theme-'+hash(category+'|'+question)})));
let promptCategory=promptCollections[0][0],promptIndex=0;
function renderGenerator(){
 const host=$('drPromptCategories'),reader=$('drGeneratedPrompt');host.replaceChildren();
 promptCollections.forEach(([category])=>{const b=button(category,()=>{promptCategory=category;promptIndex=0;renderGenerator();});b.setAttribute('aria-pressed',String(category===promptCategory));host.append(b);});
 const candidates=generatedItems.filter(item=>item.category===promptCategory),item=candidates[promptIndex%candidates.length];
 const panel=card(item,true);panel.querySelector('h2').before(node('p','dr-card-tag',item.category));reader.replaceChildren(panel);
}
$('drNextPrompt').addEventListener('click',()=>{promptIndex++;renderGenerator();});
function renderWrite(){
 const daily=$('drDailyPrompt'),custom=$('drPromptList'),saved=$('drSavedEntries');daily.replaceChildren(card(dailyItems[todayIndex()],true));renderGenerator();custom.replaceChildren();saved.replaceChildren();
 try{const all=read(),personal=customItems();personal.forEach(item=>custom.append(card(item)));if(!personal.length)custom.append(node('p','','Your own journal prompts will appear here.'));
 const seen=new Set();[...items,...dailyItems,...generatedItems,...personal].filter(item=>all.some(n=>n.affirmationId===item.id&&n.kind!=='reflection-prompt')).forEach(item=>{if(!seen.has(item.id)){seen.add(item.id);saved.append(card(item,true));}});if(!saved.children.length)saved.append(node('p','','Your saved reflections will appear here.'));}catch(e){saved.append(node('p','','Could not read saved reflections.'));}
}
$('drPromptForm').addEventListener('submit',e=>{e.preventDefault();const title=$('drPromptTitle').value.trim(),question=$('drPromptText').value.trim(),status=$('drPromptStatus');if(!question)return;try{const id='journal-custom-'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36));write(all=>[...all,{id,affirmationId:id,kind:'reflection-prompt',title:title||'My journal prompt',question,text:question,createdAt:new Date().toISOString()}]);e.target.reset();renderWrite();status.textContent='Prompt created.';}catch(err){status.textContent='Could not save prompt. Check browser storage.';}});
function render(){
 document.querySelectorAll('.dr-tabs [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('drExplore').hidden=mode!=='explore';$('drJourney').hidden=mode!=='journey';$('drWrite').hidden=mode!=='write';$('drEmotions').hidden=mode!=='emotions';if(mode==='emotions')return;
 if(mode==='journey'){renderJourney();return;}if(mode==='write'){renderWrite();return;}
 $('drDeepCollection').hidden=collection!=='deep';$('drEmotionLibrary').hidden=collection!=='emotions';document.querySelectorAll('[data-collection]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.collection===collection)));if(collection==='emotions')return;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));$('drWorkspace').hidden=view!=='panel';$('drCards').hidden=view==='panel';
 if(view==='panel'){const titles=$('drTitles');titles.replaceChildren();items.forEach((item,i)=>{const b=button(item.title,()=>{selected=i;render();});b.className='dr-title';b.setAttribute('aria-current',String(i===selected));titles.append(b);});$('drReader').replaceChildren(card(items[selected]));}else{$('drCards').dataset.view=view;$('drCards').replaceChildren(...items.map(item=>card(item)));}
}
document.querySelectorAll('[data-collection]').forEach(b=>b.addEventListener('click',()=>{collection=b.dataset.collection;render();}));
document.querySelectorAll('.dr-tabs [data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;render();}));document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;render();}));window.addEventListener('storage',e=>{if(e.key===key)render();});render();
})();