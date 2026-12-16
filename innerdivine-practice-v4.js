/* InnerDivine daily practice. No network: private practice data stays in browser storage. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const STORE={journey:'innerDivine21DayJourneyV3',legacy:'innerDivine30DayJourneyV2',history:'innerDivineJourneyHistoryV1',log:'innerDivinePracticeLogV1',notes:'innerDivineNotesV1',favorites:'innerDivineFavoritesV1',personal:'innerdivine.personalizedAffirmations.v1'};
const DAY_COUNT=21;
const gitaRows=Array.isArray(window.INNERDIVINE_GITA)?window.INNERDIVINE_GITA:[];
const TOPICS=[
 {id:'universal',name:'Gratitude & Connection',primary:true},
 {id:'custom',name:'Everyday Wellbeing',primary:true},
 {id:'self',name:'Knowing Yourself',primary:true},
 {id:'personal',name:'My Affirmations',primary:true},
 ...(gitaRows.length?[{id:'gita',name:'Bhagavad Gītā'}]:[]),
 {id:'all',name:'All Affirmations'},
 {id:'examples',name:'Life Situations'},
 {id:'around',name:'Connection with Life'},
 {id:'sankalpa',name:'My Daily Sankalpa'},
 {id:'purpose',name:'Purpose & Clarity',test:/purpose|align|wisdom|focus|awareness|clarity|guidance|thought|choice/i},
 {id:'love',name:'Love & Relationships',test:/love|kind|relationship|friend|family|dignity|respect|compassion|care|heart/i},
 {id:'wellbeing',name:'Health & Well-being',test:/heal|health|sleep|rest|body|well.being|vibrant|resilien/i},
 {id:'peace',name:'Inner Peace',test:/peace|seren|calm|within|soul|accept|still|self.reflection|releas/i},
 {id:'gratitude',name:'Gratitude & Service',test:/grateful|gratitude|service|blessing|giving|selfless|divine grace/i},
 {id:'strength',name:'Strength & Trust',test:/strength|confidence|courage|trust|protect|discipline|resilien|growth/i}
];
const pool=Array.isArray(AFFIRMATION_POOL)?AFFIRMATION_POOL:[];
const withinCards=[...document.querySelectorAll('#selfSection .self-theme-card')];
const selfAffirmationTexts=new Set(withinCards.map(card=>card.querySelector('.self-affirmation-text')?.textContent?.trim()).filter(Boolean));
withinCards.forEach(card=>{
 const title=card.querySelector('h3')?.textContent?.trim();
 const affirmation=card.querySelector('.self-affirmation-text')?.textContent?.trim();
 const identity=card.dataset.legacyAffirmation||affirmation;
 if(title&&affirmation&&!pool.some(x=>(x.identity||x.affirmation)===identity))pool.push({title,affirmation,identity,sourceUnverified:card.dataset.sourceUnverified==='true',sourceTitle:'Within Me · '+title,within:true});
});
pool.forEach(item=>{
 if(['Healthy Body, Creative Mind','Restful Sleep'].includes(item.title)){item.within=true;item.sourceTitle='Within Me · '+item.title;}
});
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
pool.forEach((item,i)=>{item.id='aff-'+hash(item.identity||item.affirmation);item.poolIndex=i;item.tags=TOPICS.filter(t=>t.test&&t.test.test(item.title+' '+item.affirmation)).map(t=>t.id);if(i<7){item.tags.unshift('universal','around');item.sourceTitle='Gratitude & Connection · '+item.title;}else if(i<17){item.tags.unshift('custom');if(![7,15,16].includes(i))item.tags.push('around');item.sourceTitle='Everyday Wellbeing · '+item.title;}else{item.tags.unshift('self');item.sourceTitle='Knowing Yourself · '+item.title;if(item.title==='The Divine in All Beings')item.tags.push('around');}});
// Append library examples after existing journey items to preserve saved indexes.
for(const example of (typeof PERSONALIZED_EXAMPLES==='undefined'?[]:PERSONALIZED_EXAMPLES)){
 const existing=pool.find(item=>item.affirmation===example.affirmation);
 if(existing){existing.tags=[...new Set([...existing.tags,'examples','universal'])];existing.keywords=[existing.keywords,example.keywords].filter(Boolean).join(' ');if(example.safetyNote)existing.safetyNote=example.safetyNote;continue;}
 const item={...example,id:'aff-'+hash(example.affirmation),poolIndex:pool.length,sourceTitle:'Life Situations · '+example.title,tags:['examples','universal',...TOPICS.filter(t=>t.test&&t.test.test(example.title+' '+example.affirmation)).map(t=>t.id)]};
 pool.push(item);
}
// Append Gītā after the legacy pool: saved journey indexes and rotations remain unchanged.
const legacyPoolLength=pool.length;
for(const row of gitaRows){
 const item={title:row.title,affirmation:row.affirmation,id:'journal-theme-'+hash('Bhagavad Gītā|'+row.question),poolIndex:pool.length,sourceTitle:row.source,keywords:'Bhagavad Gita Geetha '+row.source+' '+row.theme,gita:row,tags:['gita',...TOPICS.filter(t=>t.test&&t.test.test(row.title+' '+row.affirmation)).map(t=>t.id)]};
 pool.push(item);
}
const byId=new Map(pool.map(item=>[item.id,item]));
function safeGet(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value===null?fallback:value;}catch(error){return fallback;}}
function safeSet(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(error){alert('This browser could not save your changes. Check available storage or private browsing settings.');return false;}}
function uid(){return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function dateKey(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
function formatDate(iso){const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(iso))?iso+'T12:00:00':iso);return Number.isNaN(date.getTime())?String(iso||''):date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});}
function shuffle(items){const arr=items.slice();for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function balancedSequence(locked){
 const fixed=locked||{};
 const used=new Set(Object.values(fixed));
 const within=shuffle(pool.map((_,i)=>i).filter(i=>pool[i].within&&!used.has(i)&&!pool[i].sourceUnverified&&!pool[i].example&&!pool[i].gita));
 const around=shuffle(pool.map((_,i)=>i).filter(i=>!pool[i].within&&!used.has(i)&&!pool[i].sourceUnverified&&!pool[i].example&&!pool[i].gita));
 const seq=Array(DAY_COUNT);
 for(let i=0;i<DAY_COUNT;i++){
  if(Object.prototype.hasOwnProperty.call(fixed,i)){seq[i]=fixed[i];continue;}
  const prefer=i%2===0?within:around,other=i%2===0?around:within;
  const source=prefer.length?prefer:other;
  if(!source.length)throw Error('Not enough unique affirmations to complete a 21-day journey.');
  seq[i]=source.shift();
 }
 return seq;
}
function validSequence(seq){return Array.isArray(seq)&&seq.length===DAY_COUNT&&new Set(seq).size===DAY_COUNT&&seq.every(i=>Number.isInteger(i)&&i>=0&&i<legacyPoolLength);}
function loadJourney(){
 const existing=safeGet(STORE.journey,null);
 if(existing&&validSequence(existing.sequence))return {sequence:existing.sequence,completed:existing.completed&&typeof existing.completed==='object'?existing.completed:{},selectedDay:Math.min(DAY_COUNT,Math.max(1,Number(existing.selectedDay)||1)),startedAt:existing.startedAt||dateKey(new Date())};
 const old=safeGet(STORE.legacy,null);
 if(old&&validSequence(old.sequence)){
  const migration={sequence:old.sequence.slice(),completed:old.completed||{},selectedDay:Math.min(DAY_COUNT,Math.max(1,Number(old.selectedDay)||1)),startedAt:dateKey(new Date())};
  safeSet(STORE.journey,migration);return migration;
 }
 if(old&&Array.isArray(old.sequence)&&old.sequence.length===30&&Object.keys(old.completed||{}).length){
  const archive=safeGet(STORE.history,[]);
  if(!archive.some(x=>x.legacyDays===30&&JSON.stringify(x.completed)===JSON.stringify(old.completed)))safeSet(STORE.history,[...archive,{...old,legacyDays:30,archivedAt:new Date().toISOString()}].slice(-25));
 }
 const fresh={sequence:balancedSequence(),completed:{},selectedDay:1,startedAt:dateKey(new Date())};
 safeSet(STORE.journey,fresh);return fresh;
}
let journey=loadJourney();
/* Preserve day numbers and completion records; replace only unverified text slots. */
if(journey.sequence.some(i=>pool[i]?.sourceUnverified)){
 const used=new Set(journey.sequence.filter(i=>!pool[i]?.sourceUnverified));
 journey.sequence=journey.sequence.map(i=>{
  if(!pool[i]?.sourceUnverified)return i;
  const replacement=pool.findIndex((item,index)=>!item.sourceUnverified&&!item.gita&&!used.has(index)&&item.within);
  const next=replacement>=0?replacement:pool.findIndex((item,index)=>!item.sourceUnverified&&!item.gita&&!used.has(index));
  if(next<0)return i;
  used.add(next);return next;
 });
 safeSet(STORE.journey,journey);
}

let selectedDay=journey.selectedDay,selectedExploreId=pool[0]?.id||'',selectedTopic='universal',search='',favoriteFilter='all',mode='journey',notesOpen={};
let exploreView='panel';
if(journey.completed[selectedDay]&&journey.completed[selectedDay]!==dateKey(new Date())){
 const next=Array.from({length:DAY_COUNT},(_,i)=>i+1).find(n=>n>=selectedDay&&!journey.completed[n]);
 if(next)selectedDay=next;
}
const $node=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x;};
const saveJourney=()=>{journey.selectedDay=selectedDay;safeSet(STORE.journey,journey);};
let favorites=safeGet(STORE.favorites,{lists:[{id:'default',name:'Favorites'}],items:{}});
if(!favorites||!Array.isArray(favorites.lists)||!favorites.items)favorites={lists:[{id:'default',name:'Favorites'}],items:{}};
if(!favorites.lists.some(x=>x.id==='default'))favorites.lists.unshift({id:'default',name:'Favorites'});
let notes=safeGet(STORE.notes,[]);
if(!Array.isArray(notes))notes=[];
let practiceLog=safeGet(STORE.log,[]);
if(!Array.isArray(practiceLog))practiceLog=[];
if(!practiceLog.length && !safeGet('innerDivinePracticeHistoryClearedV1',false)){
 Object.entries(journey.completed).forEach(([n,date])=>{
  const index=journey.sequence[Number(n)-1],item=pool[index];
  if(item)practiceLog.push({id:uid(),affirmationId:item.id,title:item.title,day:Number(n),date:String(date),recordedAt:String(date)+'T12:00:00'});
 });
 if(practiceLog.length)safeSet(STORE.log,practiceLog);
}
const saveFavorites=()=>safeSet(STORE.favorites,favorites);
const saveNotes=()=>safeSet(STORE.notes,notes);
const saveLog=()=>safeSet(STORE.log,practiceLog);
const personalEntries=()=>{const items=safeGet(STORE.personal,[]);return Array.isArray(items)?items.filter(x=>x&&typeof x.text==='string').map(x=>({id:'personal-'+x.id,title:x.title||'My affirmation',affirmation:x.text,personal:true})):[];};
const getItem=id=>byId.get(id)||personalEntries().find(x=>x.id===id);
function favoriteIn(itemId,listId){return (favorites.items[itemId]||[]).includes(listId);}
function favoriteCount(itemId){return (favorites.items[itemId]||[]).length;}
function toggleFavorite(itemId,listId){
 const set=new Set(favorites.items[itemId]||[]);
 if(set.has(listId))set.delete(listId);else set.add(listId);
 if(set.size)favorites.items[itemId]=[...set];else delete favorites.items[itemId];
 if(saveFavorites()){refreshAffirmationButtons();renderFavoriteFilters();renderExploreList();decoratePersonalItems();decorateLibraryCards();}
}
function renderFavoriteListPicker(container,item){
 if(!container||!item)return;
 container.replaceChildren();
 const head=$node('div','favorite-editor-title','Add to a list');container.append(head);
 favorites.lists.forEach(list=>{
  const label=$node('label','favorite-check-row'),cb=$node('input');
  cb.type='checkbox';cb.checked=favoriteIn(item.id,list.id);cb.addEventListener('change',()=>toggleFavorite(item.id,list.id));
  label.append(cb,$node('span','',list.name));container.append(label);
 });
 const add=$node('div','favorite-create-row'),field=$node('input'),btn=$node('button','','Create list');
 field.type='text';field.maxLength=50;field.placeholder='New list name';field.setAttribute('aria-label','New favorite list name');
 const create=()=>{
  const name=field.value.trim();if(!name)return;
  if(favorites.lists.some(l=>l.name.toLowerCase()===name.toLowerCase())){alert('That list already exists.');return;}
  const id='list-'+uid();favorites.lists.push({id,name});(favorites.items[item.id]||(favorites.items[item.id]=[])).push(id);
  saveFavorites();renderFavoriteListPicker(container,item);renderFavoriteFilters();renderExploreList();refreshAffirmationButtons();decorateLibraryCards();
 };
 btn.type='button';btn.addEventListener('click',create);field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();create();}});
 add.append(field,btn);container.append(add);
}
function countNotes(id){return notes.filter(n=>n.affirmationId===id).length;}
function renderNotesPanel(host,item){
 if(!host||!item)return;
 host.replaceChildren();
 let editingId=null;
 const heading=$node('div','reflection-heading');
 heading.append($node('strong','','My reflections'));
 host.append(heading);
 if(item.personal){
  const stored=safeGet(STORE.personal,[]).find(x=>'personal-'+x.id===item.id);
  if(stored&&(stored.situation||stored.intention||stored.action)){
   const context=$node('details','pa-saved-context');context.open=true;
   context.append($node('summary','','My original reflection'));
   for(const [label,value] of [['Situation',stored.situation],['Needed quality or action',[stored.intention,stored.action].filter(Boolean).join('\n')]]){
    if(value){const section=$node('div','pa-saved-context-row');section.append($node('strong','',label),$node('p','',value));context.append(section);}
   }
   host.append(context);
  }
 }
 const textarea=$node('textarea','reflection-textarea');
 textarea.rows=4;textarea.maxLength=10000;textarea.placeholder='What stood out to you? What would you like to remember?';
 textarea.setAttribute('aria-label','Write a personal reflection on '+item.title);
 const row=$node('div','reflection-editor-actions'),save=$node('button','reflection-save','Save reflection'),cancel=$node('button','reflection-cancel','Cancel edit'),feedback=$node('span','reflection-feedback');
 cancel.type='button';cancel.hidden=true;save.type='button';
 row.append(save,cancel,feedback);host.append(textarea,row);
 const privacy=$node('p','reflection-subtitle','Saved in this browser, not in the cloud. Anyone using this browser profile may see it. ');const privacyLink=$node('a','','Data and Privacy');privacyLink.href='#backup';privacyLink.addEventListener('click',event=>{event.preventDefault();$('siteBackupOpen').click();});privacy.append(privacyLink);host.append(privacy);
 const entries=$node('div','reflection-list');host.append(entries);
 function redraw(){
  entries.replaceChildren();
  const related=notes.filter(n=>n.affirmationId===item.id).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  if(!related.length){entries.append($node('p','reflection-empty','Your reflections will appear here, with the date they were written.'));return;}
  related.forEach(n=>{
   const article=$node('article','reflection-entry'),top=$node('div','reflection-entry-top');
   const stamp=$node('time','',formatDate(n.updatedAt||n.createdAt));
   const buttons=$node('div','reflection-entry-buttons'),edit=$node('button','','Edit'),remove=$node('button','','Delete');
   edit.type='button';remove.type='button';
   edit.addEventListener('click',()=>{editingId=n.id;textarea.value=n.text;save.textContent='Save changes';cancel.hidden=false;textarea.focus();});
   remove.addEventListener('click',()=>{if(!confirm('Delete this reflection?'))return;notes=notes.filter(x=>x.id!==n.id);if(!saveNotes())return;redraw();renderHistory();});
   buttons.append(edit,remove);top.append(stamp,buttons);article.append(top,$node('p','',n.text));entries.append(article);
  });
 }
 save.addEventListener('click',()=>{
  const value=textarea.value.trim();if(!value){feedback.textContent='Write a reflection before saving.';return;}
  const time=new Date().toISOString();
  if(editingId){
   const entry=notes.find(n=>n.id===editingId);if(entry){entry.text=value;entry.updatedAt=time;}
  }else notes.push({id:uid(),affirmationId:item.id,text:value,createdAt:time,updatedAt:time});
  if(!saveNotes())return;
  editingId=null;textarea.value='';save.textContent='Save reflection';cancel.hidden=true;feedback.textContent='Saved in this browser.';setTimeout(()=>{if(feedback.textContent==='Saved in this browser.')feedback.textContent='';},4500);redraw();refreshAffirmationButtons();renderHistory();
 });
 cancel.addEventListener('click',()=>{editingId=null;textarea.value='';save.textContent='Save reflection';cancel.hidden=true;feedback.textContent='';});
 redraw();
}
const REFLECTION_PROMPTS={
  "Divine Alignment": [
    "What do I understand from this affirmation?",
    "What does divine mean to me?",
    "What does divine alignment mean to me?",
    "What is my deeper purpose?"
  ],
  "An Instrument of Love": [
    "What do I understand from this affirmation?",
    "What does love mean to me?",
    "What does it mean to me to be an instrument of love?",
    "When do I feel loved?"
  ],
  "A Channel of Grace": [
    "What do I understand from this affirmation?",
    "What does grace mean to me?",
    "When have I experienced grace in my life?",
    "How might I share it with those around me?"
  ],
  "Healthy Body, Loving Mind": [
    "What do I understand from this affirmation?",
    "What does a healthy body and a loving mind mean to me?",
    "What is my body asking me to notice today?",
    "What would help me care for my body, mind and inner life today?"
  ],
  "Pure Thoughts, Sweet Words, Selfless Deeds": [
    "What do I understand from this affirmation?",
    "What do pure thoughts, sweet words and selfless deeds mean to me in everyday life?",
    "What am I telling myself today, and how does it affect the way I live?",
    "Which quality would I like to bring into my choices tomorrow?"
  ],
  "Love, Dignity & Respect": [
    "What do I understand from this affirmation?",
    "What does love mean to me?",
    "What do dignity and respect mean to me?",
    "When did I feel truly heard or connected with someone today?"
  ],
  "Radiating Love & Blessings": [
    "What do I understand from this affirmation?",
    "What does a blessing mean to me?",
    "What does it mean to radiate love and blessings through my thoughts and interactions?",
    "How can I share a little of the joy I experienced with someone else?"
  ],
  "Connected to the Divine": [
    "What do I understand from this affirmation?",
    "What does divine mean to me?",
    "What does being connected to the divine mean to me?",
    "When did I recognize something sacred or meaningful within myself today?"
  ],
  "Surrounded by Loving Souls": [
    "What do I understand from this affirmation?",
    "What does a loving soul mean to me?",
    "Who makes me feel loved?",
    "What have I received today that I may have overlooked?"
  ],
  "Inner Connection & Serenity": [
    "What do I understand from this affirmation?",
    "What does serenity mean to me?",
    "What does being connected to myself mean to me?",
    "What helps me feel connected with my inner self and recognize serenity in others?"
  ],
  "Healthy Relationships": [
    "What do I understand from this affirmation?",
    "What does a healthy relationship mean to me?",
    "When did I feel truly heard or connected with someone today?",
    "What boundary would help me care for myself and others with respect?"
  ],
  "Radiating Love": [
    "What do I understand from this affirmation?",
    "What does love mean to me?",
    "What does it mean to radiate love?",
    "How can I share a little of the joy I experienced with someone else?"
  ],
  "Recognising Virtues & Joy": [
    "What do I understand from this affirmation?",
    "What does joy mean to me?",
    "What virtues do I appreciate in others?",
    "What small moment brought me joy or appreciation today?"
  ],
  "Joy Through Connection": [
    "What do I understand from this affirmation?",
    "What does joy mean to me?",
    "What does connection mean to me?",
    "What do I discover about joy when I connect with and learn from other people?"
  ],
  "Healthy Body, Creative Mind": [
    "What do I understand from this affirmation?",
    "What does creativity mean to me?",
    "What is my body asking me to notice today?",
    "What gives me a sense of renewal, and how can I make space for it?"
  ],
  "Restful Sleep": [
    "What do I understand from this affirmation?",
    "What does rest mean to me?",
    "What helps me feel rested?",
    "What am I carrying that I can gently set aside for now?"
  ],
  "The Divine Within": [
    "What do I understand from this affirmation?",
    "What does divine mean to me?",
    "What do I understand by Inner Divine?",
    "Who am I when I set aside all my titles, roles, and responsibilities?"
  ],
  "Love and Self-Acceptance": [
    "What do I understand from this affirmation?",
    "What does self-acceptance mean to me?",
    "Am I extending to myself the same compassion that I offer others?",
    "What can I acknowledge as it is, even if I wish it were different?"
  ],
  "Honoring My Journey": [
    "What do I understand from this affirmation?",
    "What does honoring my journey mean to me?",
    "What did today teach me about myself?",
    "Can I experience fulfillment without constantly accomplishing something?"
  ],
  "Honoring Inner Silence": [
    "What do I understand from this affirmation?",
    "What does inner silence mean to me?",
    "What do I notice about myself when I have a moment of quiet?",
    "What helps me return to the present when my mind feels busy?"
  ],
  "Honoring My Dharma": [
    "What do I understand from this affirmation?",
    "What does dharma mean to me?",
    "Where do my choices reflect what truly matters to me?",
    "Am I living from my inner truth or from the expectations of others?"
  ],
  "Honoring My Boundaries": [
    "What do I understand from this affirmation?",
    "What does a boundary mean to me?",
    "What boundary would help me care for myself and others with respect?",
    "What feeling or thought needs my attention today?"
  ],
  "Inner Wisdom": [
    "What do I understand from this affirmation?",
    "What does inner wisdom mean to me?",
    "What does my soul need that my busy mind has been overlooking?",
    "What do I notice about myself when I have a moment of quiet?"
  ],
  "Honoring My Evolution": [
    "What do I understand from this affirmation?",
    "What does personal growth mean to me?",
    "What did a challenge teach me about myself?",
    "What awareness would I like to carry into tomorrow?"
  ],
  "Honoring My Existence": [
    "What do I understand from this affirmation?",
    "What does honoring my existence mean to me?",
    "Who am I when I set aside all my titles, roles, and responsibilities?",
    "Can I experience fulfillment without constantly accomplishing something?"
  ],
  "The Divine in All Beings": [
    "What do I understand from this affirmation?",
    "What does divine mean to me?",
    "Where did I notice beauty, kindness or interconnectedness in the world around me?",
    "How can my thoughts, words and actions express the connection I feel with life?"
  ],
  "Purpose and Selfless Service": [
    "What do I understand from this affirmation?",
    "What does selfless service mean to me?",
    "What is meaningful to you?",
    "What small action would bring me closer to the way I wish to live?"
  ],
  "Honoring My Life Journey": [
    "What do I understand from this affirmation?",
    "What does my life journey mean to me?",
    "What did a challenge teach me about myself?",
    "Am I living from my inner truth or from the expectations of others?"
  ],
  "Honoring the Divine Within": [
    "What do I understand from this affirmation?",
    "What do I understand by Inner Divine?",
    "What does divine mean to me?",
    "When did I recognize something sacred or meaningful within myself today?"
  ],
  "Honoring the Healer Within": [
    "What do I understand from this affirmation?",
    "What does healing mean to me?",
    "What is my body asking me to notice today?",
    "What would help me care for my body, mind and inner life today?"
  ],
  "Honoring My Imperfections": [
    "What do I understand from this affirmation?",
    "What does accepting my imperfections mean to me?",
    "Am I extending to myself the same compassion that I offer others?",
    "What can I acknowledge as it is, even if I wish it were different?"
  ],
  "Wisdom of My Soul": [
    "What do I understand from this affirmation?",
    "What does soul mean to me?",
    "What does my soul need that my busy mind has been overlooking?",
    "Am I living from my inner truth or from the expectations of others?"
  ]
};
function renderReflectionPrompts(host,item){
 if(!host||!item)return;
 host.replaceChildren();
 host.append($node('strong','','Pause and reflect'));
 const themePrompts={purpose:'What does purpose mean to me?',love:'What does love mean to me?',wellbeing:'What is my body asking me to notice today?',peace:'What does peace mean to me?',gratitude:'What does gratitude mean to me?',strength:'What does inner strength mean to me?'};
 const prompts=item.gita?[item.gita.question]:REFLECTION_PROMPTS[item.title]||["What do I understand from this affirmation?",...topicFor(item).filter(id=>themePrompts[id]).slice(0,1).map(id=>themePrompts[id]),'What feeling or thought needs my attention today?','What small action would bring me closer to the way I wish to live?'];
 const list=$node('ul','affirmation-reflection-prompts');prompts.forEach(q=>list.append($node('li','',q)));host.append(list);
 host.append($node('p','reflection-subtitle','Take a moment to consider these questions. Write your thoughts if you wish.'));
 const editor=$node('div','affirmation-reflection-editor');host.append(editor);renderNotesPanel(editor,item);
}
function matchingMeaning(item){return null;}
function gitaContext(item){
 const section=$node('section','gita-companion');
 section.append($node('p','reader-eyebrow',item.gita.source));
 const verse=$node('p','gita-verse',item.gita.verse);verse.lang='sa';section.append(verse);
 section.append($node('h4','','Meaning'),$node('p','',item.gita.meaning),$node('h4','','Reflect within'),$node('p','gita-question',item.gita.question));
 const link=$node('a','gita-reflection-link','Explore this reflection');link.href='reflections.html#gita-'+item.gita.id;section.append(link);
 return section;
}
function syncGitaTab(){
 const selected=mode==='explore'&&selectedTopic==='gita'&&favoriteFilter==='all'&&!search;
 const button=$('gitaMode');if(button){button.setAttribute('aria-selected',String(selected));$('exploreMode').setAttribute('aria-selected',String(mode==='explore'&&!selected));$('exploreSection').setAttribute('aria-labelledby',selected?'gitaMode':'exploreMode');}
}

function refreshAffirmationButtons(){
 const dayItem=pool[journey.sequence[selectedDay-1]],exploreItem=getItem(selectedExploreId);
 const values=[['journey',dayItem],['explore',exploreItem]];
 values.forEach(([prefix,item])=>{
  if(!item)return;
  const b=$(prefix+'Favorite'),n=$(prefix+'Reflect');
  if(b){const on=favoriteIn(item.id,'default');b.textContent=(on?'♥':'♡')+' Favorite';b.setAttribute('aria-pressed',String(on));}
  if(n)n.textContent='Reflect';
 });
}
function openFavoritePanel(prefix,item){
 const panel=$(prefix+'FavoritePanel');if(!panel||!item)return;
 const opening=panel.hidden;['journeyFavoritePanel','exploreFavoritePanel'].forEach(id=>$(id).hidden=true);
 if(opening){panel.hidden=false;renderFavoriteListPicker(panel,item);}
}
function openNotes(prefix,item){
 const panel=$(prefix+'NotesPanel');if(!panel||!item)return;
 const opening=panel.hidden;
 if(opening){panel.hidden=false;renderReflectionPrompts(panel,item);}else panel.hidden=true;
}
function bindAffirmationActions(prefix,getCurrent){
 $(prefix+'Favorite').addEventListener('click',()=>{const item=getCurrent();if(item)toggleFavorite(item.id,'default');});
 $(prefix+'Lists').addEventListener('click',()=>openFavoritePanel(prefix,getCurrent()));
 $(prefix+'Reflect').addEventListener('click',()=>openNotes(prefix,getCurrent()));
}
let journeyView='panel';
const AFFIRMATION_EMPHASIS={
 "Divine Alignment": [
  "divine grace",
  "conscious awareness",
  "highest spiritual purpose"
 ],
 "An Instrument of Love": [
  "instrument of your love and grace",
  "kind, caring, and loving souls"
 ],
 "A Channel of Grace": [
  "your channel",
  "your love and blessings"
 ],
 "Healthy Body, Loving Mind": [
  "healthy resilient body",
  "pure loving mind",
  "we are all connected",
  "divinity and serenity"
 ],
 "Pure Thoughts, Sweet Words, Selfless Deeds": [
  "pure and loving",
  "sweet, polite and respectful",
  "selfless and noble"
 ],
 "Love, Dignity & Respect": [
  "love, dignity, and respect"
 ],
 "Radiating Love & Blessings": [
  "radiate love and blessings"
 ],
 "Connected to the Divine": [
  "pure, loving, calm, peaceful, powerful soul",
  "always connected to the divine"
 ],
 "Surrounded by Loving Souls": [
  "kind, caring, and loving souls"
 ],
 "Inner Connection & Serenity": [
  "connected with my inner self",
  "serenity and divinity"
 ],
 "Healthy Relationships": [
  "physically and mentally healthy",
  "mutually loving and respectful"
 ],
 "Radiating Love": [
  "radiate love and blessings"
 ],
 "Recognising Virtues & Joy": [
  "recognise the virtues",
  "share with them",
  "very joyful"
 ],
 "Joy Through Connection": [
  "Connecting with people",
  "learning something from each other",
  "enhances my happiness"
 ],
 "Healthy Body, Creative Mind": [
  "healthy resilient human body",
  "constructive creative loving mind"
 ],
 "Restful Sleep": [
  "restful, rejuvenating sleep",
  "well rested, calm, and vibrant",
  "magnificent creation"
 ],
 "The Divine Within": ["true reflection of the divine","divine within me"],
 "The Healer Within": ["healing and well-being of others","my own body, mind, and soul","compassion, nourishment, and care"],
 "Body, Mind, and Soul": [
  "body, mind, and soul",
  "sacred expressions of universal consciousness"
 ],
 "Love and Self-Acceptance": ["permission to be human","continue learning","at peace with myself"],
 "Honoring My Journey": ["every experience, every struggle, every sacrifice, and every blessing","embrace my journey with gratitude","without judgment or regret"],
 "Honoring Inner Silence": [
  "sacred space within me",
  "rest in that silence"
 ],
 "Honoring My Dharma": [
  "opportunity to serve",
  "sincerity and dedication",
  "without becoming attached"
 ],
 "Honoring My Boundaries": [
  "compassionate without carrying everyone's burdens",
  "without abandoning myself",
  "rest, rejuvenate, and simply be"
 ],
 "Inner Wisdom": ["deeper intelligence that guides my journey","not everything needs to be controlled"],
 "Honoring My Evolution": [
  "release the need",
  "new dimensions of myself",
  "openness, courage, and curiosity"
 ],
 "Honoring My Existence": [
  "My worth is not determined",
  "worthy simply because I exist"
 ],
 "The Divine in All Beings": [
  "divine within me",
  "divine in all beings"
 ],
 "Inner Silence": [
  "sacred space within me",
  "rest in that silence"
 ],
 "Purpose and Selfless Service": [
  "opportunity to serve",
  "sincerity and dedication",
  "without becoming attached"
 ],
 "Compassionate Boundaries": [
  "compassionate without carrying everyone's burdens",
  "without abandoning myself",
  "rest, rejuvenate, and simply be"
 ],
 "Worth Beyond Accomplishments": [
  "My worth is not determined",
  "worthy simply because I exist"
 ],
 "Releasing and Letting Go": [
  "release what no longer serves",
  "higher purpose"
 ],
 "Living with Awareness": [
  "serve without losing myself",
  "love without fear",
  "live with awareness"
 ],
 "Life Expressing Through Me": [
  "not merely what I do",
  "consciousness through which life expresses itself"
 ],
 "Honoring My Life Journey": [
  "every experience, every struggle, every sacrifice, and every blessing",
  "embrace my journey with gratitude",
  "without judgment or regret"
 ],
 "Honoring the Divine Within": [
  "expression of universal consciousness",
  "sacred presence within myself"
 ],
 "Honoring the Healer Within": [
  "my own body, mind, and soul",
  "compassion, nourishment, and care"
 ],
 "Honoring My Imperfections": [
  "permission to be human",
  "continue learning",
  "at peace with myself"
 ],
 "Wisdom of My Soul": [
  "deeper intelligence that guides my journey",
  "not everything needs to be controlled"
 ]
};
function renderAffirmationWords(host,item){
 if(!host||!item)return host;
 const words=item.affirmation;
 const ranges=[];
 for(const phrase of (item.personal?[]:(AFFIRMATION_EMPHASIS[item.title]||[]))){
  const start=words.indexOf(phrase);
  if(start>=0)ranges.push([start,start+phrase.length]);
 }
 ranges.sort((a,b)=>a[0]-b[0]);
 const flow=$node('span','affirmation-text-flow');host.replaceChildren(flow);let cursor=0;
 for(const [start,end] of ranges){
  if(start<cursor)continue;
  flow.append(document.createTextNode(words.slice(cursor,start)));
  const span=$node('span','affirmation-emphasis',words.slice(start,end));
  flow.append(span);cursor=end;
 }
 flow.append(document.createTextNode(words.slice(cursor)));
 return host;
}
function renderJourneyCollection(){
 const host=$('journeyCollection'),toolbar=$('journeyViewSelector');if(!host||!toolbar)return;
 const panel=journeyView==='panel';
 $('journeyWorkspace').hidden=!panel;host.hidden=panel;$('journeyCollectionTools').hidden=panel;
 $('journeyViewCount').textContent=Object.keys(journey.completed).length+' of 21 days complete';
 toolbar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===journeyView)));
 if(panel)return;
 host.replaceChildren();host.dataset.view=journeyView;
 journey.sequence.forEach((index,i)=>{
  const item=pool[index],day=i+1;if(!item)return;
  const card=$node('article','trial-affirmation-card document-boundary'),om=$node('div','document-om','ॐ');om.setAttribute('aria-hidden','true');
  card.append(om,renderCardTags($node('div','practice-card-tags'),item),$node('p','reader-eyebrow','Day '+day+' of 21'),$node('h3','',item.title),$node('p','practice-reminder','Center · Breathe · Read · Internalize · Reflect'),renderAffirmationWords($node('p','trial-words'),item),$node('p','practice-intention','Feel it. Embody it. Live it.'));
  const actions=$node('div','reader-action-row'),fav=$node('button','','♡ Favorite'),list=$node('button','','+ List'),note=$node('button','','Reflect'),done=$node('button','primary-practice-action');
  const lists=$node('div','favorite-editor'),notesBox=$node('div','reflection-panel');lists.hidden=true;notesBox.hidden=true;
  [fav,list,note,done].forEach(b=>b.type='button');
  const refresh=()=>{const on=favoriteIn(item.id,'default');fav.textContent=(on?'♥':'♡')+' Favorite';fav.setAttribute('aria-pressed',String(on));note.textContent='Reflect';done.textContent=journey.completed[day]?'✓ Day complete · Practice again':practiceLabel(item.id);done.setAttribute('aria-pressed',String(Boolean(journey.completed[day])));};
  refresh();
  fav.addEventListener('click',()=>{toggleFavorite(item.id,'default');refresh();});
  list.addEventListener('click',()=>{lists.hidden=!lists.hidden;if(!lists.hidden)renderFavoriteListPicker(lists,item);});
  note.addEventListener('click',()=>{notesBox.hidden=!notesBox.hidden;if(!notesBox.hidden)renderReflectionPrompts(notesBox,item);});
  notesBox.addEventListener('click',()=>queueMicrotask(refresh));
  done.addEventListener('click',()=>{selectedDay=day;$('journeyComplete').click();});
  actions.append(fav,list,note,done);card.append(actions,lists,notesBox);host.append(card);
 });
}
$('journeyViewSelector')?.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{journeyView=b.dataset.view;renderJourneyCollection();}));
$('journeyCollectionShuffle')?.addEventListener('click',()=>$('journeyShuffle').click());
$('journeyCollectionReset')?.addEventListener('click',()=>$('journeyReset').click());
function renderJourney(){
 const item=pool[journey.sequence[selectedDay-1]];if(!item)return;
 saveJourney();
 $('journeyDayLabel').textContent='Day '+selectedDay+' of 21 · '+(item.within?'Reflection':'Affirmation');
 renderCardTags($('journeyCardTags'),item);
 $('journeyDayTitle').textContent=item.title;
 renderAffirmationWords($('journeyWords'),item);
 $('journeyComplete').textContent=journey.completed[selectedDay]?'✓ Day complete · Practice again':practiceLabel(item.id);
 $('journeyComplete').setAttribute('aria-pressed',String(Boolean(journey.completed[selectedDay])));
 $('journeyNext').disabled=selectedDay===DAY_COUNT;
 $('journeyPrevious').disabled=selectedDay===1;
 const count=Object.keys(journey.completed).length;
 $('journeyCount').textContent=count+' of 21 days complete';
 $('journeyProgress').parentElement.setAttribute('aria-valuenow',String(count));
 $('journeyProgress').style.width=(count/DAY_COUNT*100)+'%';
 const list=$('journeyDayList');list.replaceChildren();
 for(let i=0;i<DAY_COUNT;i++){
  const x=pool[journey.sequence[i]],n=i+1,button=$node('button','journey-day-button day-btn');
  button.type='button';button.dataset.day=String(n);button.setAttribute('aria-current',String(n===selectedDay));
  if(journey.completed[n])button.classList.add('is-complete','done');
  button.setAttribute('aria-label','Day '+n+': '+x.title+(journey.completed[n]?', practiced':''));
  button.append($node('span','journey-list-title',x.title),$node('span','journey-list-done',journey.completed[n]?'✓':''));
  button.addEventListener('click',()=>{selectedDay=n;renderJourney();if(innerWidth<770){$('journeySidebar').classList.remove('is-open');$('journeySidebarToggle').setAttribute('aria-expanded','false');$('journeyReader').scrollIntoView({behavior:'smooth',block:'start'});}});
  list.append(button);
 }
 const meaning=$('journeyMeaning');meaning.replaceChildren();
 const matched=matchingMeaning(item);if(matched){matched.open=false;meaning.append(matched);}meaning.hidden=!matched;
 $('journeyFavoritePanel').hidden=true;$('journeyNotesPanel').hidden=true;
 refreshAffirmationButtons();renderHistory();renderJourneyCollection();
}
function renderHistory(){
 const parent=$('practiceHistoryList');if(!parent)return;
 parent.replaceChildren();
 const log=practiceLog.slice().sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)));
 const heading=$('practiceHistory')?.querySelector('summary');
 if(heading)heading.firstChild.textContent='Practice History ('+log.length+') ';
 const summary=$node('div','history-summary');
 summary.append($node('span','',log.length+' '+(log.length===1?'practice':'practices')),$node('span','',new Set(log.map(x=>x.date)).size+' active '+(new Set(log.map(x=>x.date)).size===1?'day':'days')));
 const clear=$node('button','history-clear','Clear history');
 clear.type='button';clear.disabled=!log.length;clear.title='Delete practice history only';
 clear.addEventListener('click',()=>{
  if(!practiceLog.length)return;
  if(!confirm('Clear all practice history on this browser? This cannot be undone unless you have a backup. Your favorites, lists, affirmations, reflections and 21-day progress will stay.'))return;
  practiceLog=[];safeSet('innerDivinePracticeHistoryClearedV1',true);saveLog();renderHistory();refreshPracticeIndicators();
 });
 summary.append(clear);parent.append(summary);
 if(!log.length){parent.append($node('p','history-empty','No practice history yet. Your completed practices will appear here.'));return;}
 const groups=new Map();
 for(const entry of log){
  const date=entry.date||dateKey(new Date(entry.recordedAt));
  const key=date+'|'+(entry.affirmationId||entry.title||'unknown');
  if(!groups.has(key))groups.set(key,{date,entry,count:0});
  groups.get(key).count++;
 }
 let date=null,group;
 for(const {date:entryDate,entry,count} of groups.values()){
  if(entryDate!==date){date=entryDate;group=$node('div','history-date-group');group.append($node('h3','history-date-heading',formatDate(date)));parent.append(group);}
  const item=getItem(entry.affirmationId),row=$node('button','history-row'),copy=$node('div','history-description');
  row.type='button';
  const timestamp=new Date(entry.recordedAt),time=Number.isNaN(timestamp.getTime())?'':timestamp.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  const collection=item?.personal?'My Affirmations':TOPICS.find(t=>t.primary&&topicFor(item||{title:'',affirmation:''}).includes(t.id))?.name||'Explore';
  copy.append($node('strong','',item?.title||entry.title||'Affirmation'),$node('span','',(entry.day?'Journey · Day '+entry.day:collection)+(time?' · Last '+time:'')));
  const repetition=$node('span','history-repeat','× '+count);
  repetition.setAttribute('aria-label',count+' practice '+(count===1?'session':'sessions'));
  row.append($node('span','history-check','✓'),copy,repetition,$node('span','history-chevron','›'));
  row.addEventListener('click',()=>{
   const index=journey.sequence.findIndex(i=>pool[i]?.id===entry.affirmationId);
   if(entry.day&&index>=0){selectedDay=index+1;journeyView='panel';switchView('journey',true,false);renderJourney();scrollToVisibleSection($('journeyReader'),true);}
   else if(item){selectedExploreId=item.id;selectedTopic=item.personal?'personal':'all';favoriteFilter='all';search='';$('exploreSearch').value='';exploreView='panel';document.querySelectorAll('#exploreViewSelector button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view==='panel')));renderTopics();switchView('explore',true,true);}
  });
  group.append(row);
 }
}

$('journeySidebarToggle').addEventListener('click',()=>{const open=$('journeySidebar').classList.toggle('is-open');$('journeySidebarToggle').setAttribute('aria-expanded',String(open));});
$('journeyComplete').addEventListener('click',()=>{
 const item=pool[journey.sequence[selectedDay-1]];
 const now=new Date(),date=dateKey(now);
 if(!journey.completed[selectedDay])journey.completed[selectedDay]=date;
 practiceLog.push({id:uid(),affirmationId:item.id,title:item.title,day:selectedDay,date,recordedAt:now.toISOString()});
 saveLog();renderJourney();refreshPracticeIndicators();
});
$('journeyNext').addEventListener('click',()=>{if(selectedDay<DAY_COUNT){selectedDay++;renderJourney();}});
$('journeyPrevious').addEventListener('click',()=>{if(selectedDay>1){selectedDay--;renderJourney();}});
$('journeyShuffle').addEventListener('click',()=>{
 if(!confirm('Reshuffle the remaining days? Completed days and their notes will stay unchanged.'))return;
 const fixed={};Object.keys(journey.completed).forEach(k=>{fixed[Number(k)-1]=journey.sequence[Number(k)-1];});
 const current=journey.sequence.slice();
 try{journey.sequence=balancedSequence(fixed);}catch(error){alert(error.message);return;}
 const unfinished=Array.from({length:DAY_COUNT},(_,i)=>i+1).find(n=>!journey.completed[n]);
 if(unfinished)selectedDay=unfinished;
 saveJourney();renderJourney();
});
$('journeyReset').addEventListener('click',()=>{
 if(!confirm('Begin a new 21-day journey? Your past progress will be archived. Favorite lists, reflections, and practice history will remain.'))return;
 const archive=safeGet(STORE.history,[]);
 safeSet(STORE.history,[...archive,{...journey,archivedAt:new Date().toISOString(),legacyDays:21}].slice(-25));
 journey={sequence:balancedSequence(),completed:{},selectedDay:1,startedAt:dateKey(new Date())};
 selectedDay=1;saveJourney();renderJourney();
});
bindAffirmationActions('journey',()=>pool[journey.sequence[selectedDay-1]]);
function renderCardTags(host,item){
 host.replaceChildren();
 const ids=item.personal?['personal',...topicFor(item)]:topicFor(item);
 const tags=TOPICS.filter(t=>ids.includes(t.id)&&t.id!=='all'&&t.id!=='sankalpa');
 tags.forEach(topic=>{
  const tag=$node('span','practice-topic-tag',topic.name);
  host.append(tag);
 });
 host.hidden=!tags.length;
 return host;
}
function topicFor(item){return item.tags&&item.tags.length?item.tags:TOPICS.filter(t=>t.test&&t.test.test(item.title+' '+item.affirmation)).map(t=>t.id);}
function renderTopics(){
 const host=$('exploreTopics');host.replaceChildren();syncGitaTab();
 const primary=$node('div','explore-primary-collections'),secondary=$node('div','explore-secondary-tags');
 primary.setAttribute('role','group');primary.setAttribute('aria-label','Affirmation collections');secondary.setAttribute('role','group');secondary.setAttribute('aria-label','Affirmation tags');host.append(primary,secondary);
 TOPICS.forEach(topic=>{
  const button=$node('button','explore-topic',topic.name);button.type='button';button.dataset.topic=topic.id;
  if(topic.primary){const mark=$node('span','collection-mark',({universal:'✧',custom:'✿',self:'♡',personal:'◇'})[topic.id]);mark.setAttribute('aria-hidden','true');button.prepend(mark);}
  button.setAttribute('aria-pressed',String(topic.id===selectedTopic&&favoriteFilter==='all'));
  button.addEventListener('click',()=>{selectedTopic=topic.id;favoriteFilter='all';search='';$('exploreSearch').value='';if(topic.id==='gita'||location.hash.startsWith('#gita'))history.replaceState(null,'',location.pathname+(topic.id==='gita'?'#gita':'#explore'));renderFavoriteFilters();renderTopics();renderExploreList();requestAnimationFrame(()=>requestAnimationFrame(()=>{const target=topic.id==='sankalpa'?$('sankalpaFeature'):topic.id==='universal'&&!$('universalFeature').hidden&&$('universalFeature').childElementCount?$('universalFeature'): $('exploreViewSelector').closest('.collection-view-toolbar');scrollToVisibleSection(target,!matchMedia('(prefers-reduced-motion: reduce)').matches);}));});
  (topic.primary?primary:secondary).append(button);
 });
}
function closeLists(){
 const menu=$('exploreListsPanel');
 if(!menu)return;
 menu.hidden=true;
 $('exploreListsButton').setAttribute('aria-expanded','false');
}
function selectFavoriteFilter(id){
 favoriteFilter=id;selectedTopic='all';search='';$('exploreSearch').value='';
 renderTopics();switchView('explore',true,false);closeLists();requestAnimationFrame(()=>scrollToVisibleSection($('exploreCurrentFilter').hidden?$('exploreTopics'):$('exploreCurrentFilter'),true));
}
function renderFavoriteFilters(){
 const button=$('exploreFavoritesButton'),options=$('exploreListsChoices'),listButton=$('exploreListsButton');
 if(!button||!options||!listButton)return;
 const any=favoriteFilter==='any';
 button.setAttribute('aria-pressed',String(any));
 button.setAttribute('aria-label','Favorites');button.title=any?'Show all affirmations':'Favorites';
 const named=favorites.lists.find(list=>list.id===favoriteFilter);
 listButton.title=named&&named.id!=='default'?'My lists: '+named.name:'My lists';listButton.setAttribute('aria-label',listButton.title);
 listButton.setAttribute('aria-pressed',String(Boolean(named)));
 options.replaceChildren();
 favorites.lists.forEach(list=>{
  const count=Object.values(favorites.items).filter(ids=>Array.isArray(ids)&&ids.includes(list.id)).length;
  const pick=$node('button','explore-list-choice');
  pick.type='button';pick.setAttribute('aria-pressed',String(favoriteFilter===list.id));
  pick.append($node('span','',list.name),$node('small','',String(count)));
  pick.addEventListener('click',()=>selectFavoriteFilter(list.id));
  options.append(pick);
 });
 renderFavoriteManager();
}
function renderFavoriteManager(){
 const panel=$('favoritesManagePanel');if(!panel)return;
 panel.replaceChildren();
 panel.append($node('strong','favorite-manager-title','Organize your lists'));
 const form=$node('form','favorite-manager-create'),name=$node('input'),create=$node('button','','Create');
 name.type='text';name.placeholder='New list name';name.maxLength=50;name.setAttribute('aria-label','New favorite list name');
 create.type='submit';form.append(name,create);
 form.addEventListener('submit',e=>{
  e.preventDefault();const value=name.value.trim();if(!value)return;
  if(favorites.lists.some(list=>list.name.toLocaleLowerCase()===value.toLocaleLowerCase())){alert('That list already exists.');return;}
  favorites.lists.push({id:'list-'+uid(),name:value});
  if(saveFavorites()){renderFavoriteFilters();renderExploreList();}
 });
 panel.append(form);
 favorites.lists.filter(list=>list.id!=='default').forEach(list=>{
  const row=$node('div','favorite-manager-row'),title=$node('span','',list.name);
  const rename=$node('button','','Rename'),remove=$node('button','','Delete');
  rename.type='button';remove.type='button';
  rename.addEventListener('click',()=>{
   const input=prompt('Rename this list',list.name);if(input===null)return;
   const value=input.trim().slice(0,50);if(!value)return;
   if(favorites.lists.some(other=>other.id!==list.id&&other.name.toLocaleLowerCase()===value.toLocaleLowerCase())){alert('That name already exists.');return;}
   list.name=value;if(saveFavorites())renderFavoriteFilters();
  });
  remove.addEventListener('click',()=>{
   if(!confirm('Delete the list "'+list.name+'"? The affirmations and their reflections will be kept.'))return;
   favorites.lists=favorites.lists.filter(other=>other.id!==list.id);
   for(const id of Object.keys(favorites.items)){
    favorites.items[id]=favorites.items[id].filter(value=>value!==list.id);
    if(!favorites.items[id].length)delete favorites.items[id];
   }
   if(favoriteFilter===list.id)favoriteFilter='all';
   if(saveFavorites()){renderFavoriteFilters();renderExploreList();refreshAffirmationButtons();decoratePersonalItems();decorateLibraryCards();}
  });
  row.append(title,rename,remove);panel.append(row);
 });
}
$('exploreFavoritesButton').addEventListener('click',()=>selectFavoriteFilter(favoriteFilter==='any'?'all':'any'));
$('exploreListsButton').addEventListener('click',()=>{
 const menu=$('exploreListsPanel'),open=menu.hidden;menu.hidden=!open;
 $('exploreListsButton').setAttribute('aria-expanded',String(open));
 if(open)renderFavoriteFilters();
});
$('favoritesManageToggle').addEventListener('click',()=>{
 const panel=$('favoritesManagePanel'),open=panel.hidden;
 panel.hidden=!open;$('favoritesManageToggle').setAttribute('aria-expanded',String(open));
 if(open)renderFavoriteManager();
});
document.addEventListener('click',event=>{
 const controls=document.querySelector('.explore-list-actions');
 if(controls&&!controls.contains(event.target))closeLists();
});
function filteredItems(){
 const personal=personalEntries();
 let items=selectedTopic==='personal'?personal:[...pool,...(search||favoriteFilter!=='all'?personal:[])];
 if(favoriteFilter==='any')items=items.filter(x=>favoriteCount(x.id)>0);
 else if(favoriteFilter!=='all')items=items.filter(x=>favoriteIn(x.id,favoriteFilter));
 const normalize=value=>String(value||'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const q=normalize(search);
 const searchable=item=>[item.title,item.affirmation,item.sourceTitle,item.keywords,item.tags?.includes('universal')?'core universal gratitude':'',item.tags?.includes('custom')?'custom everyday':'',item.tags?.includes('self')?'self affirmations':'',...TOPICS.filter(t=>(item.personal&&t.id==='personal')||topicFor(item).includes(t.id)||t.id==='all').map(t=>t.name)].map(normalize).join(' ');
 return items.filter(item=>!item.sourceUnverified).filter(item=>(selectedTopic==='all'||(selectedTopic==='personal'?item.personal:topicFor(item).includes(selectedTopic)))&&(!q||q.split(/\s+/).every(term=>searchable(item).includes(term))));
}
function renderExploreList(){
 const filterStatus=$('exploreCurrentFilter');if(filterStatus){filterStatus.replaceChildren();const named=favorites.lists.find(list=>list.id===favoriteFilter);const label=favoriteFilter==='any'?'Favorites':named?'My List: '+named.name:'';filterStatus.hidden=!label;if(label){filterStatus.append($node('span','',label));}}
 const gratitudeFeatured=selectedTopic==='universal'&&favoriteFilter==='all'&&!search;
 $('universalFeature').hidden=true;
 const continueExploring=document.querySelector('#exploreSection > .core-afterword');if(continueExploring)continueExploring.hidden=!gratitudeFeatured;
 $('selfFeature').hidden=true;
 const special=selectedTopic==='sankalpa';
 $('sankalpaFeature').hidden=!special;
 
 $('exploreMatchCount').hidden=special;
 const collectionView=!special&&exploreView!=='panel';
 $('exploreViewSelector').hidden=special;
 $('exploreTrialCards').hidden=!collectionView;
 $('exploreWorkspace').hidden=special||collectionView;
 if(special){$('exploreReader').hidden=true;return;}
 const items=filteredItems();$('exploreMatchCount').textContent=items.length+' affirmations';
 if(collectionView){renderTrialCards(items);return;}
 const list=$('exploreResults'),scrollTop=list.scrollTop;list.replaceChildren();
 if(!items.length){list.append($node('p','explore-empty',selectedTopic==='personal'&&!search?'Your saved personalized affirmations will appear here.':'No matches. Try a different theme or search.'));$('exploreReader').hidden=true;return;}
 if(!items.some(x=>x.id===selectedExploreId))selectedExploreId=items[0].id;
 items.forEach(item=>{
  const b=$node('button','explore-result'),top=$node('div','explore-result-top');
  b.type='button';b.dataset.affirmationId=item.id;b.setAttribute('aria-current',String(item.id===selectedExploreId));
  const indicators=$node('span','explore-result-indicators');const check=$node('span','explore-result-practiced');indicators.append($node('span','explore-result-heart',favoriteCount(item.id)?'♥':''),check);top.append($node('span','explore-result-name',item.title),indicators);
  b.append(top);if(search)b.append($node('small','explore-result-source',item.personal?'My Affirmations':item.sourceTitle?.split(' · ')[0]||'Explore Affirmations'));updatePracticeIndicator(b,item.id);
  b.addEventListener('click',()=>{selectedExploreId=item.id;renderExploreList();renderExploreReader();if(innerWidth<770)$('exploreReader').scrollIntoView({behavior:'smooth',block:'start'});});
  list.append(b);
 });
 list.scrollTop=scrollTop;
 $('exploreReader').hidden=false;renderExploreReader();
}
function renderTrialCards(items){
 const host=$('exploreTrialCards');host.replaceChildren();host.dataset.view=exploreView;
 if(!items.length){host.append($node('p','explore-empty',selectedTopic==='personal'&&!search?'Your saved personalized affirmations will appear here.':'No matches. Try a different theme or search.'));return;}
 items.forEach(item=>{
  const card=$node('article','trial-affirmation-card document-boundary');
  const om=$node('div','document-om','ॐ');om.setAttribute('aria-hidden','true');
  card.append(om,renderCardTags($node('div','practice-card-tags'),item),$node('h3','',item.title),$node('p','practice-reminder','Center · Breathe · Read · Internalize · Reflect'),renderAffirmationWords($node('p','trial-words'),item),$node('p','practice-intention','Feel it. Embody it. Live it.'));
  if(!item.personal){const meaning=matchingMeaning(item);if(meaning){meaning.open=false;card.append(meaning);}}
  if(item.gita)card.append(gitaContext(item));
  if(item.safetyNote)card.append($node('p','practice-note',item.safetyNote));
  const actions=$node('div','reader-action-row'),fav=$node('button','','♡ Favorite'),list=$node('button','','+ List'),note=$node('button','','Reflect'),done=$node('button','','✓ Mark Practiced');
  const lists=$node('div','favorite-editor'),notesBox=$node('div','reflection-panel');lists.hidden=true;notesBox.hidden=true;
  [fav,list,note,done].forEach(b=>b.type='button');
  const refresh=()=>{const on=favoriteIn(item.id,'default');fav.textContent=(on?'♥':'♡')+' Favorite';fav.setAttribute('aria-pressed',String(on));const practiced=isPracticedOutsideJourney(item.id);done.textContent=practiceLabel(item.id);done.setAttribute('aria-pressed',String(practiced));};
  refresh();
  fav.addEventListener('click',()=>toggleFavorite(item.id,'default'));
  list.addEventListener('click',()=>{lists.hidden=!lists.hidden;if(!lists.hidden)renderFavoriteListPicker(lists,item);});
  note.addEventListener('click',()=>{notesBox.hidden=!notesBox.hidden;if(!notesBox.hidden)renderReflectionPrompts(notesBox,item);});
  done.addEventListener('click',()=>{markPracticeOutsideJourney(item);refresh();});
  actions.append(fav,list,note,done);card.append(actions,lists,notesBox);host.append(card);
 });
}
document.querySelectorAll('#exploreViewSelector button').forEach(button=>button.addEventListener('click',()=>{
 exploreView=button.dataset.view;
 document.querySelectorAll('#exploreViewSelector button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 renderExploreList();
}));
function renderExploreReader(){
 const item=getItem(selectedExploreId);if(!item)return;
 $('exploreTitle').textContent=item.title;
 renderAffirmationWords($('exploreWords'),item);
 renderCardTags($('exploreSource'),item);
 const completed=isPracticedOutsideJourney(item.id);
 $('exploreComplete').textContent=practiceLabel(item.id);
 $('exploreComplete').setAttribute('aria-pressed',String(completed));
 const explanation=$('exploreMeaning');explanation.replaceChildren();
 if(!item.personal){const meaning=matchingMeaning(item);if(meaning){meaning.open=false;explanation.append(meaning);}}
 if(item.gita)explanation.append(gitaContext(item));
 if(item.safetyNote)explanation.append($node('p','practice-note',item.safetyNote));
 explanation.hidden=!explanation.children.length;
 $('exploreFavoritePanel').hidden=true;$('exploreNotesPanel').hidden=true;
 refreshAffirmationButtons();
}
$('exploreSearch').addEventListener('input',e=>{search=e.target.value.trim();if(mode!=='explore'||search){selectedTopic='all';favoriteFilter='all';renderTopics();}if(mode!=='explore')switchView('explore',true,false);else renderExploreList();});


bindAffirmationActions('explore',()=>getItem(selectedExploreId));
function updatePracticeIndicator(row,id){const count=practiceCountToday(id),check=row.querySelector('.explore-result-practiced');if(!check)return;check.textContent=count?'✓':'';check.hidden=!count;check.title=count?'Practiced today ('+count+')':'';check.setAttribute('aria-label',count?'Practiced today '+count+' times':'');row.setAttribute('aria-label',(getItem(id)?.title||'Affirmation')+(count?', practiced today '+count+' times':''));}
function refreshPracticeIndicators(){document.querySelectorAll('#exploreResults [data-affirmation-id]').forEach(row=>updatePracticeIndicator(row,row.dataset.affirmationId));}
function practiceCountToday(id){return practiceLog.filter(x=>x.affirmationId===id&&x.date===dateKey(new Date())).length;}
function isPracticedOutsideJourney(id){return practiceCountToday(id)>0;}
function practiceLabel(id){const count=practiceCountToday(id);return count?'✓ Practiced today ('+count+') · Practice again':'✓ Mark Practiced';}
function markPracticeOutsideJourney(item){
 if(!item)return;
 const date=dateKey(new Date());
 practiceLog.push({id:uid(),affirmationId:item.id,title:item.title,day:null,date,recordedAt:new Date().toISOString()});
 saveLog();refreshPracticeIndicators();renderHistory();if(exploreView==='panel')renderExploreReader();decoratePersonalItems();decorateLibraryCards();
}
$('exploreComplete').addEventListener('click',()=>markPracticeOutsideJourney(getItem(selectedExploreId)));
function decoratePersonalItems(){
 const host=document.querySelector('[data-pa-items]');if(!host)return;
 host.querySelectorAll('[data-personal-affirmation-id]').forEach(article=>{
  const id='personal-'+article.dataset.personalAffirmationId,actions=article.querySelector('.personalized-item-actions');
  if(!actions)return;
  let fav=actions.querySelector('[data-personal-favorite]'),reflect=actions.querySelector('[data-personal-reflect]');
  if(!fav){fav=$node('button');fav.type='button';fav.dataset.personalFavorite='1';actions.prepend(fav);fav.addEventListener('click',()=>toggleFavorite(id,'default'));}
  if(!reflect){
   reflect=$node('button');reflect.type='button';reflect.dataset.personalReflect='1';actions.insertBefore(reflect,fav.nextSibling);
   reflect.addEventListener('click',()=>{
    const item=getItem(id);if(!item)return;
    let area=article.querySelector('.personal-notes-area');
    if(!area){area=$node('div','personal-notes-area');article.append(area);}
    const opening=area.hidden||!area.children.length;
    area.hidden=!opening;if(opening)renderReflectionPrompts(area,item);
   });
  }
  fav.textContent=(favoriteIn(id,'default')?'♥':'♡')+' Favorite';
  fav.setAttribute('aria-pressed',String(favoriteIn(id,'default')));
  reflect.textContent='Reflect';
  let practiced=actions.querySelector('[data-personal-practiced]');
  if(!practiced){practiced=$node('button');practiced.type='button';practiced.dataset.personalPracticed='1';actions.append(practiced);
   practiced.addEventListener('click',()=>markPracticeOutsideJourney(getItem(id)));}
  practiced.textContent=practiceLabel(id);
 });
}
const personalList=document.querySelector('[data-pa-items]');
if(personalList){new MutationObserver(()=>decoratePersonalItems()).observe(personalList,{childList:true});decoratePersonalItems();}
document.addEventListener('innerdivine:edit-personal',()=>{switchView('create',true,false);$('personalCreateTab')?.click();});
document.addEventListener('innerdivine:personal-saved',event=>{
 decoratePersonalItems();renderExploreList();renderHistory();
 if(event.detail?.source==='editor')requestAnimationFrame(()=>requestAnimationFrame(()=>scrollToVisibleSection($('savedAffirmations'),true)));
});
function scrollToVisibleSection(target,smooth){
 if(!target)return;
 const siteBar=document.querySelector('.site-nav');
 const tabBar=$('dailyPracticeNav');
 const topOffset=(siteBar?siteBar.getBoundingClientRect().height:0)
                +(tabBar?tabBar.getBoundingClientRect().height:0)+18;
 const absoluteTop=Math.max(0,window.scrollY+target.getBoundingClientRect().top-topOffset);
 window.scrollTo({top:absoluteTop,behavior:smooth?'smooth':'instant'});
}
function switchView(name,updateHash=true,scroll=false){
 const requested=String(name||'journey').replace(/^#/,'');
 const gitaRequest=gitaRows.length&&(requested==='gita'||requested.startsWith('gita-'));
 const aliases={
  today:'journey','21-day':'journey',journey:'journey',
  contemplation:'explore',collection:'explore',around:'explore',within:'explore',self:'explore',core:'explore',
  favorites:'explore',lists:'explore',search:'explore',examples:'explore',
  personalize:'create',personalized:'create',write:'create',my:'create',
  saved:'create',savedAffirmations:'create','saved-affirmations':'create','personalized-library':'create',
  'personalizedKeyIdea':'create','custom-examples':'create'
 };
 mode=gitaRequest?'explore':['journey','explore','create'].includes(requested)?requested:(aliases[requested]||'journey');
 if(gitaRequest){
  selectedTopic='gita';favoriteFilter='all';search='';$('exploreSearch').value='';
  const target=pool.find(item=>item.gita&&item.gita.id===requested.slice(5));
  if(target)selectedExploreId=target.id;
  renderTopics();
 }else if(requested==='explore'&&selectedTopic==='gita'){selectedTopic='universal';renderTopics();}

 for(const key of ['journey','explore','create']){
  const tab=$(key+'Mode');
  if(tab)tab.setAttribute('aria-selected',String(key===mode));
 }
 $('journeySection').hidden=mode!=='journey';
 $('exploreSection').hidden=mode!=='explore';
 $('contemplationSection').hidden=true;
 $('personalWorkspace').hidden=mode!=='create';
 $('createSection').hidden=mode!=='create';
 syncGitaTab();
 if(requested==='favorites'||requested==='lists'||requested==='search'){selectedTopic='all';favoriteFilter=requested==='favorites'?'any':'all';search=new URLSearchParams(location.search).get('q')||'';$('exploreSearch').value=search;renderTopics();}
 if(requested==='examples'){selectedTopic='examples';favoriteFilter='all';search='';$('exploreSearch').value='';renderTopics();}
 if(mode==='explore'){renderFavoriteFilters();renderExploreList();if(requested==='lists'){$('exploreListsPanel').hidden=false;$('exploreListsButton').setAttribute('aria-expanded','true');}if(requested==='search')$('exploreSearch').focus({preventScroll:true});}
 if(mode==='create')decoratePersonalItems();
 const historyPanel=$('practiceHistory');const historyHost=mode==='create'?$('personalWorkspace'):$(mode+'Section');if(historyPanel&&historyHost)historyHost.append(historyPanel);renderHistory();
 const toSaved=['my','saved','savedAffirmations','saved-affirmations'].includes(requested);
 const content=toSaved?$('savedAffirmations'):(mode==='create'?$('createSection'):$(mode+'Section'));
 if(updateHash){
  const canonical=gitaRequest?requested:mode==='create'?(toSaved?'my':'write'):mode;
  history.replaceState(null,'',location.pathname+'#'+canonical);
 }
 if(scroll)requestAnimationFrame(()=>requestAnimationFrame(()=>scrollToVisibleSection(content,true)));
}
if(gitaRows.length){const tab=$('gitaMode');if(tab)tab.addEventListener('click',event=>{event.preventDefault();switchView('gita',true,true);});}
['journey','explore','create'].forEach(name=>{
 $(name+'Mode').addEventListener('click',event=>{event.preventDefault();switchView(name,true,true);});
});
window.addEventListener('hashchange',()=>switchView(location.hash.slice(1),false,true));
const nav=document.querySelector('.site-nav');
const syncHeader=()=>{if(nav)document.documentElement.style.setProperty('--id-global-nav-height',Math.ceil(nav.getBoundingClientRect().height)+'px');};
syncHeader();addEventListener('resize',syncHeader,{passive:true});
if(nav&&typeof ResizeObserver!=='undefined')new ResizeObserver(syncHeader).observe(nav);
function decorateLibraryCards(){
 const cards=[...document.querySelectorAll('#coreSection article.card,#customSection article.card,#selfSection article.self-theme-card,#selfSection article.card')];
 cards.forEach(card=>{
  const raw=card.querySelector(':scope > .self-affirmation-text')?.textContent||card.querySelector(':scope > p:not(.card-topic)')?.textContent||'';
  const normalized=raw.trim().replace(/\s+/g,' ');
  const item=pool.find(x=>card.dataset.legacyAffirmation&&x.identity===card.dataset.legacyAffirmation)||pool.find(x=>x.title===card.querySelector('h3')?.textContent?.trim()&&x.affirmation.replace(/\s+/g,' ')===normalized)||pool.find(x=>x.affirmation.replace(/\s+/g,' ')===normalized)
   ||pool.find(x=>x.title===card.querySelector('h3')?.textContent?.trim());
  if(!item)return;
  let buttons=card.querySelector('.innerdivine-card-actions');
  if(!buttons){
   buttons=$node('div','innerdivine-card-actions');
   const fav=$node('button','','♡ Favorite'),list=$node('button','','+ List'),note=$node('button','','Reflect'),practiced=$node('button','','✓ Mark Practiced');
   [fav,list,note,practiced].forEach(b=>b.type='button');
   fav.dataset.cardFav='1';note.dataset.cardNote='1';practiced.dataset.cardPracticed='1';
   const listBox=$node('div','favorite-editor'),noteBox=$node('div','reflection-panel');listBox.hidden=true;noteBox.hidden=true;
   fav.addEventListener('click',()=>toggleFavorite(item.id,'default'));
   list.addEventListener('click',()=>{listBox.hidden=!listBox.hidden;if(!listBox.hidden)renderFavoriteListPicker(listBox,item);});
   note.addEventListener('click',()=>{noteBox.hidden=!noteBox.hidden;if(!noteBox.hidden)renderReflectionPrompts(noteBox,item);});
   practiced.addEventListener('click',()=>markPracticeOutsideJourney(item));
   buttons.append(fav,list,note,practiced,listBox,noteBox);
   card.append(buttons);
  }
  const fav=buttons.querySelector('[data-card-fav]'),note=buttons.querySelector('[data-card-note]'),practiced=buttons.querySelector('[data-card-practiced]');
  fav.textContent=(favoriteIn(item.id,'default')?'♥':'♡')+' Favorite';fav.setAttribute('aria-pressed',String(favoriteIn(item.id,'default')));
  note.textContent='Reflect';
  practiced.textContent=practiceLabel(item.id);
 });
}
const collectionStyle=document.createElement('style');collectionStyle.textContent='#exploreTopics{display:flex;flex-direction:column;align-items:stretch;gap:10px}#exploreTopics .explore-primary-collections{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:min(100%,880px);margin:0 auto}#exploreTopics .explore-secondary-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;border-top:1px solid #e6d8d4;padding-top:8px}#exploreTopics .explore-primary-collections .explore-topic{display:flex;align-items:center;justify-content:center;gap:7px;background:#f5eaf1;color:#62415c;border:1px solid #d5bdcf;border-radius:8px;font-weight:600;padding:9px 8px;min-height:42px;margin:0;white-space:normal;line-height:1.25}#exploreTopics .collection-mark{color:#a17c39;font-size:1.15em;line-height:1}#exploreTopics .explore-primary-collections .explore-topic[aria-pressed=true] .collection-mark{color:#f6dfaa}@media(max-width:650px){#exploreTopics .explore-primary-collections{grid-template-columns:repeat(2,minmax(0,1fr))}}#exploreTopics .explore-primary-collections .explore-topic[aria-pressed=true]{background:#76536d;color:white;border-color:#76536d}#exploreTopics .explore-secondary-tags .explore-topic{font-size:.85rem;padding:6px 12px}';document.head.append(collectionStyle);
const feature=$('universalFeature'),selfFeature=$('selfFeature'),reference=$('exploreReferenceLibrary');
const gratitude=$('coreSection'),selfCollection=$('selfSection');
if(gratitude){gratitude.hidden=false;feature.append(gratitude);}
if(selfCollection){selfCollection.hidden=false;selfFeature.append(selfCollection);}
const additional=$('customSection');
if(additional){additional.hidden=false;reference.append(additional);}
const afterword=gratitude?.querySelector('.core-afterword');
if(afterword){$('exploreSection').append(afterword);afterword.hidden=true;}
const olderLink=afterword?.querySelector('a[href="#more-around-heading"]');
if(olderLink)olderLink.addEventListener('click',event=>{
 event.preventDefault();selectedTopic='all';favoriteFilter='all';renderTopics();renderFavoriteFilters();renderExploreList();
 scrollToVisibleSection($('exploreWorkspace').hidden?$('exploreTrialCards'):$('exploreWorkspace'),true);
});
document.body.classList.add('id-ready');
decorateLibraryCards();
function exportEverything(){
 const data={format:'innerdivine-practice-backup',version:1,exportedAt:new Date().toISOString(),
  favorites,notes,practiceLog,journey,personalizedAffirmations:safeGet(STORE.personal,[])};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=$node('a');
 a.href=url;a.download='innerdivine-my-practice-'+dateKey(new Date())+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('practiceExport').addEventListener('click',exportEverything);
$('reflectionPdfExport')?.addEventListener('click',async()=>{
 const status=$('reflectionPdfStatus');
 const entries=notes.filter(n=>n&&typeof n.text==='string'&&n.text.trim()).slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).map(n=>({title:(getItem(n.affirmationId)?.title||n.title||'Reflection')+' · '+formatDate(n.createdAt||n.updatedAt),text:n.text}));
 if(!entries.length){status.textContent='No saved reflections to download yet.';return;}
 try{await window.InnerDivinePdfBackup.download(entries,{title:'My Saved Reflections',filename:'innerdivine-my-reflections-'+dateKey(new Date())+'.pdf'});status.textContent='Reflections PDF downloaded.';}catch(error){status.textContent='Could not prepare the PDF. Please try again.';}
});

$('practiceRestore').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 const status=$('practiceBackupStatus');status.textContent='';delete status.dataset.error;
 if(file.size>8*1024*1024){status.dataset.error='true';status.textContent='That backup is too large. Please choose a file under 8 MB.';return;}
 e.target.disabled=true;
 try{
  const data=JSON.parse(await file.text());
  if(data.format!=='innerdivine-practice-backup'||data.version!==1)throw Error('Unrecognized backup');
  if(!await window.InnerDivineRestoreUI.confirm({fileName:file.name}))return;
  let storageFailed=false;
  const write=(key,value)=>{if(!safeSet(key,value))storageFailed=true;};
  if(data.journey&&validSequence(data.journey.sequence)){journey={...data.journey};selectedDay=Math.max(1,Math.min(DAY_COUNT,Number(journey.selectedDay)||1));journey.selectedDay=selectedDay;write(STORE.journey,journey);}
  if(Array.isArray(data.notes)){const map=new Map([...notes,...data.notes].filter(n=>n&&typeof n.id==='string'&&typeof n.text==='string').map(n=>[n.id,n]));notes=[...map.values()];write(STORE.notes,notes);}
  if(Array.isArray(data.practiceLog)){const map=new Map([...practiceLog,...data.practiceLog].filter(n=>n&&typeof n.id==='string').map(n=>[n.id,n]));practiceLog=[...map.values()];write(STORE.log,practiceLog);}
  if(data.favorites&&Array.isArray(data.favorites.lists)&&data.favorites.items){
   data.favorites.lists.forEach(l=>{if(l&&typeof l.id==='string'&&typeof l.name==='string'&&!favorites.lists.some(x=>x.id===l.id))favorites.lists.push(l);});
   for(const [id,lists] of Object.entries(data.favorites.items))if(Array.isArray(lists))favorites.items[id]=[...new Set([...(favorites.items[id]||[]),...lists.filter(x=>favorites.lists.some(l=>l.id===x))])];
   write(STORE.favorites,favorites);
  }
  if(Array.isArray(data.personalizedAffirmations)){
   const old=personalEntries(),existing=new Set(old.map(x=>x.id));
   const items=safeGet(STORE.personal,[]);
   data.personalizedAffirmations.forEach(p=>{if(p&&typeof p.id==='string'&&typeof p.text==='string'&&!existing.has('personal-'+p.id)){items.push(p);existing.add('personal-'+p.id);}});
   write(STORE.personal,items);
  }
  if(storageFailed){status.dataset.error='true';status.textContent='Some entries could not be saved. Browser storage may be full. Keep your backup and try again.';return;}
  window.InnerDivineRestoreUI.refresh();
 }catch(error){status.dataset.error='true';status.textContent='Could not restore this backup. Please choose a valid InnerDivine JSON backup.';}
 finally{e.target.disabled=false;}
});
function setupContemplations(){
 const titles=['Beyond My Roles','Self-Compassion','Listening to My Soul','Letting Go','Fulfillment Beyond Achievement','Living My Inner Truth','Peace Within'];
 const questions=[...document.querySelectorAll('#contemplationSource li')].map((li,i)=>{const question=li.textContent.trim();return {id:'contemplation-'+hash(question),title:question,shortTitle:titles[i]||question};});
 const selector=$('contemplationViewSelector'),workspace=$('contemplationWorkspace'),results=$('contemplationResults'),reader=$('contemplationReader'),cards=$('contemplationCards');
 if(!selector||!workspace||!results||!reader||!cards)return;
 let view='panel',selected=0;
 const drafts=new Map();
 function questionCard(host,item){
  const om=$node('div','document-om','ॐ');om.setAttribute('aria-hidden','true');
  const heading=$node('h3','contemplation-title',item.shortTitle),title=$node('p','contemplation-question',item.title),button=$node('button','reflection-save','Reflect'),panel=$node('div','reflection-panel'),count=$node('span','reflection-subtitle');
  const update=()=>{const n=countNotes(item.id);count.textContent=n?n+' saved reflection'+(n===1?'':'s'):'';};
  const row=$node('div','contemplation-actions');row.append(button,count);
  button.type='button';button.setAttribute('aria-expanded','false');panel.hidden=true;
  function openEditor(){
   if(!panel.firstChild){renderNotesPanel(panel,item);const field=panel.querySelector('textarea');if(field){field.value=drafts.get(item.id)||'';field.addEventListener('input',()=>drafts.set(item.id,field.value));}panel.addEventListener('click',()=>queueMicrotask(()=>{if(field)drafts.set(item.id,field.value);update();}));}
  }
  button.addEventListener('click',()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));button.textContent=panel.hidden?'Reflect':'Close reflection';if(!panel.hidden)openEditor();update();});
  const questionFrame=$node('div','contemplation-reading affirmation-words');questionFrame.append(title);
  const header=$node('header','contemplation-heading');header.append(heading);
  const foot=$node('div','contemplation-footer');foot.hidden=true;
  update();host.append(om,header,questionFrame,row,panel,foot);
 }
 function renderReader(){reader.replaceChildren();questionCard(reader,questions[selected]);[...results.children].forEach((button,i)=>button.setAttribute('aria-current',String(i===selected)));}
 function render(){
  selector.querySelectorAll('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  workspace.hidden=view!=='panel';cards.hidden=view==='panel';
  if(view==='panel'){
   results.replaceChildren();questions.forEach((item,i)=>{const b=$node('button','explore-result',item.shortTitle);b.type='button';b.addEventListener('click',()=>{selected=i;renderReader();});results.append(b);});
   renderReader();
  }else{
   cards.replaceChildren();cards.dataset.view=view;questions.forEach(item=>{const card=$node('article','trial-affirmation-card document-boundary');questionCard(card,item);cards.append(card);});
  }
 }
 selector.querySelectorAll('button[data-view]').forEach(b=>b.addEventListener('click',()=>{if(view!==b.dataset.view){view=b.dataset.view;render();}}));
 render();
}
setupContemplations();
const originalHash=location.hash.slice(1);
renderJourney();renderTopics();renderFavoriteFilters();renderExploreList();
switchView(originalHash||'journey',false,Boolean(originalHash));
})();
