(function(){
'use strict';
const gitaRows=Array.isArray(window.INNERDIVINE_GITA)?window.INNERDIVINE_GITA:[];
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
promptCollections.push(...[["Affirmations & Inner Divine",[["Understanding Inner Divine","What do I understand by Inner Divine?"],["Divine Alignment","What does divine alignment mean to me? How do my daily choices, words and actions reflect my deeper purpose?"],["An Instrument of Love","What does it mean to me to be an instrument of love?"],["A Channel of Grace","What do I understand by grace, and how might I share it with those around me?"],["Healthy Body, Loving Mind","What does a healthy body and a loving mind mean to me?"],["Pure Thoughts, Sweet Words, Selfless Deeds","What do pure thoughts, sweet words and selfless deeds mean to me in everyday life?"],["Love, Dignity & Respect","How do I understand love, dignity and respect? How do I express them in my relationships?"],["Radiating Love & Blessings","What does it mean to radiate love and blessings through my thoughts and interactions?"],["Connected to the Divine","What does being connected to the divine mean to me?"],["Inner Connection & Serenity","What helps me feel connected with my inner self and recognize serenity in others?"],["Recognising Virtues & Joy","What does joy mean to me? How do I experience joy when I recognize and appreciate the virtues in others?"],["Joy Through Connection","What do I discover about joy when I connect with and learn from other people?"],["Healthy Body, Creative Mind","How do I nurture a resilient body and a constructive, creative, loving mind?"],["Restful Sleep","What does rest and renewal mean to me, and how can I make space for them?"]]]]);
if(gitaRows.length)promptCollections.push(['Bhagavad Gītā',gitaRows.map(row=>[row.title+' · '+row.source.split(' · ')[1],row.question])]);
const generatedItems=promptCollections.flatMap(([category,rows])=>rows.map(([title,question])=>({title,question,category,id:'journal-theme-'+hash(category+'|'+question)})));
const gitaById=new Map(gitaRows.map(row=>['journal-theme-'+hash('Bhagavad Gītā|'+row.question),row]));
let promptCategory=promptCollections[0][0],promptIndex=0;
function personalAffirmationPrompts(){
 try{
  const raw=JSON.parse(localStorage.getItem('innerdivine.personalizedAffirmations.v1')||'[]');
  const entries=Array.isArray(raw)?raw:Array.isArray(raw.entries)?raw.entries:[];
  return entries.flatMap(entry=>{
   const affirmation=typeof entry.text==='string'?entry.text:typeof entry.affirmation==='string'?entry.affirmation:'';
   if(!affirmation.trim()||!entry.id)return [];
   const title=entry.title||'My affirmation';
   const question='What does this affirmation mean to me, and how can I embody it in my daily life?';
   return [{id:'journal-personal-'+entry.id,title,question,category:'My Affirmations',sourceAffirmation:affirmation}];
  });
 }catch(e){return [];}
}

let journalSelected=null;
promptCategory='All Reflections';
function allExploreItems(){return [...items.map(x=>({...x,category:'Deeper Reflections'})),...dailyItems.map(x=>({...x,category:'Daily Prompts'})),...generatedItems,...personalAffirmationPrompts()];}
function promptReader(item,next){
 const panel=card(item,true);
 const tag=panel.querySelector('.dr-card-tag');
 if(tag)tag.textContent=item.category||'Journal';else panel.querySelector('h2').before(node('p','dr-card-tag',item.category||'Journal'));
 const related=gitaById.get(item.id);
 if(related){
  const context=node('section','gita-companion');context.append(node('p','dr-card-tag',related.source));
  const verse=node('p','gita-verse',related.verse);verse.lang='sa';context.append(verse,node('h3','','Meaning'),node('p','',related.meaning),node('h3','','Affirmation'),node('p','dr-intention',related.affirmation));
  const link=node('a','gita-reflection-link','Practice this affirmation');link.href='affirmations.html#gita-'+related.id;context.append(link);panel.querySelector('.dr-question').before(context);
 }
 if(item.sourceAffirmation)panel.querySelector('.dr-question').before(node('p','dr-question',item.sourceAffirmation));
 if(next){const controls=node('div','dr-prompt-nav');controls.append(button('Another prompt →',next));panel.querySelector('.dr-question').before(controls);}
 return panel;
}
function revealPrompt(id){if(window.innerWidth<761)document.getElementById(id).scrollIntoView({behavior:'smooth',block:'start'});}
function renderExplore(){
 const host=$('drPromptCategories'),all=allExploreItems(),choices=['All Reflections',...new Set(all.map(x=>x.category))];host.replaceChildren();
 if(!choices.includes(promptCategory))promptCategory=choices[0];
 choices.forEach(category=>{const b=button(category,()=>{promptCategory=category;promptIndex=0;renderExplore();revealPrompt('drExploreCount');});b.setAttribute('aria-pressed',String(category===promptCategory));host.append(b);});
 const candidates=all.filter(item=>promptCategory==='All Reflections'||item.category===promptCategory);
 promptIndex=Math.min(promptIndex,Math.max(0,candidates.length-1));
 $('drExploreCount').textContent=candidates.length+' reflection prompts';
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 $('drWorkspace').hidden=view!=='panel';$('drCards').hidden=view==='panel';
 if(view==='panel'){
  const titles=$('drTitles');titles.replaceChildren();candidates.forEach((item,i)=>{const b=button(item.title,()=>{promptIndex=i;renderExplore();revealPrompt('drReader');});b.className='dr-title';b.setAttribute('aria-current',String(i===promptIndex));titles.append(b);});
  $('drReader').replaceChildren(promptReader(candidates[promptIndex],()=>{promptIndex=(promptIndex+1)%candidates.length;renderExplore();$('drReader').scrollIntoView({behavior:'smooth',block:'start'});}));
 }else{$('drCards').dataset.view=view;$('drCards').replaceChildren(...candidates.map(item=>promptReader(item)));}
}
function renderJournalReader(personal){
 const today=dailyItems[todayIndex()], candidates=[{...today,category:'Prompt of the Day'},...dailyItems.filter(x=>x.id!==today.id).map(x=>({...x,category:'Daily Prompts'})),...personal.map(x=>({...x,category:'My Journal Prompts'}))];
 let index=candidates.findIndex(x=>x.id===journalSelected);if(index<0)index=0;journalSelected=candidates[index].id;
 const rail=$('drJournalTitles');rail.replaceChildren();candidates.forEach((item,i)=>{const b=button((i===0?'Today · ':'')+item.title,()=>{journalSelected=item.id;renderJournalReader(personal);revealPrompt('drDailyPrompt');});b.className='dr-title';b.setAttribute('aria-current',String(i===index));rail.append(b);});
 $('drDailyPrompt').replaceChildren(promptReader(candidates[index],()=>{journalSelected=candidates[(index+1)%candidates.length].id;renderJournalReader(personal);$('drDailyPrompt').scrollIntoView({behavior:'smooth',block:'start'});}));
}
function renderWrite(){
 const daily=$('drDailyPrompt'),custom=$('drPromptList'),saved=$('drSavedEntries');custom.replaceChildren();saved.replaceChildren();
 try{const all=read(),personal=customItems();renderJournalReader(personal);personal.forEach(item=>custom.append(card(item)));if(!personal.length)custom.append(node('p','','Your own journal prompts will appear here.'));
 const seen=new Set();[...items,...dailyItems,...generatedItems,...personalAffirmationPrompts(),...personal].filter(item=>all.some(n=>n.affirmationId===item.id&&n.kind!=='reflection-prompt')).forEach(item=>{if(!seen.has(item.id)){seen.add(item.id);saved.append(card(item,true));}});if(!saved.children.length)saved.append(node('p','','Your saved reflections will appear here.'));}catch(e){saved.append(node('p','','Could not read saved reflections.'));}
}
$('drPromptForm').addEventListener('submit',e=>{e.preventDefault();const title=$('drPromptTitle').value.trim(),question=$('drPromptText').value.trim(),status=$('drPromptStatus');if(!question)return;try{const id='journal-custom-'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36));write(all=>[...all,{id,affirmationId:id,kind:'reflection-prompt',title:title||'My journal prompt',question,text:question,createdAt:new Date().toISOString()}]);e.target.reset();renderWrite();status.textContent='Prompt created.';}catch(err){status.textContent='Could not save prompt. Check browser storage.';}});
function render(){
 document.querySelectorAll('.dr-tabs [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('drExplore').hidden=mode!=='explore';$('drJourney').hidden=mode!=='journey';$('drWrite').hidden=mode!=='write';$('drEmotions').hidden=mode!=='emotions';if(mode==='emotions')return;
 if(mode==='journey'){renderJourney();return;}if(mode==='write'){renderWrite();return;}
 renderExplore();
}
document.querySelectorAll('.dr-tabs [data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;render();}));document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;render();}));window.addEventListener('storage',e=>{if(e.key===key)render();});
function openGitaHash(){
 const fragment=location.hash.slice(1);
 if(gitaRows.length&&(fragment==='gita'||fragment.startsWith('gita-'))){
  mode='explore';promptCategory='Bhagavad Gītā';
  const target=gitaRows.findIndex(row=>row.id===fragment.slice(5));promptIndex=target<0?0:target;view='panel';
  render();
  return true;
 }
 return false;
}
window.addEventListener('hashchange',openGitaHash);
if(!openGitaHash())render();
})();