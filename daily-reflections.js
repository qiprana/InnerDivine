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
let selected=0,view='panel',mode='start',journeyDay=0,journeyView='panel',collection='deep';const drafts=new Map();
function read(){const raw=localStorage.getItem(key);const data=raw?JSON.parse(raw):[];if(!Array.isArray(data))throw Error('Invalid notes');return data;}
function write(fn){const next=fn(read());localStorage.setItem(key,JSON.stringify(next));}
function button(text,fn,primary=false){const b=node('button','dr-action'+(primary?' dr-primary':''),text);b.type='button';b.addEventListener('click',fn);return b;}
function entry(n,item,refresh,onEdit){const el=node('article','dr-entry');el.append(node('time','',new Date(n.updatedAt||n.createdAt).toLocaleString()),node('p','',n.text));el.append(button('Edit',()=>onEdit(n)),button('Delete',()=>{if(!confirm('Delete this reflection?'))return;try{write(all=>all.filter(x=>x.id!==n.id));refresh();if(mode==='journey')updateJourneyProgress();}catch(e){alert('Could not save changes. Your existing data has not been cleared.');}}));return el;}
function card(item,open=false){const el=node('article','dr-card'),om=node('div','dr-om','ॐ');om.setAttribute('aria-hidden','true');el.append(om,node('h2','',item.title),node('p','dr-cue','Center · Breathe · Observe · Acknowledge · Contemplate · Journal'),node('p','dr-question',item.question),node('p','dr-intention','Pause. Explore. Discover.'));
if(items.some(q=>q.id===item.id)&&mode==='explore')el.querySelector('h2').before(node('p','dr-card-tag','Deeper Reflections'));
const actions=node('div','dr-actions'),editor=node('div','dr-editor'),field=node('textarea'),status=node('p','dr-status'),entries=node('div');let editing=null;editor.hidden=!open;field.placeholder='Allow your thoughts to unfold without judgment...';field.maxLength=10000;field.setAttribute('aria-label','My reflection on '+item.title);field.value=drafts.get(item.id)||'';field.addEventListener('input',()=>drafts.set(item.id,field.value));status.setAttribute('role','status');const reflect=button(open?'Close reflection':'My Reflection',()=>{editor.hidden=!editor.hidden;reflect.textContent=editor.hidden?'My Reflection':'Close reflection';reflect.setAttribute('aria-expanded',String(!editor.hidden));});reflect.setAttribute('aria-expanded',String(open));reflect.classList.add('dr-primary');actions.append(reflect);el.append(actions,editor);
const save=button('Save reflection',()=>{const value=field.value.trim();if(!value){status.textContent='Write a reflection first.';return;}try{const now=new Date().toISOString();write(all=>editing?all.map(x=>x.id===editing?{...x,text:value,updatedAt:now}:x):[...all,{id:crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36),affirmationId:item.id,title:item.title,question:item.question,source:item.dimension?'Wisdom reflection':item.category||'Guided reflection',text:value,createdAt:now,updatedAt:now}]);editing=null;field.value='';drafts.delete(item.id);save.textContent='Save reflection';cancel.hidden=true;status.textContent='Saved privately on this device.';refresh();if(mode==='journey')updateJourneyProgress();setTimeout(()=>{if(status.textContent==='Saved privately on this device.')status.textContent='';},4500);}catch(e){status.textContent='Could not save. Check browser storage.';}},true);
const cancel=button('Cancel edit',()=>{editing=null;field.value='';drafts.delete(item.id);save.textContent='Save reflection';cancel.hidden=true;});cancel.hidden=true;
function refresh(){entries.replaceChildren();try{read().filter(x=>x.affirmationId===item.id&&x.kind!=='reflection-prompt').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).forEach(n=>entries.append(entry(n,item,refresh,note=>{editing=note.id;field.value=note.text;save.textContent='Save changes';cancel.hidden=false;field.focus();})));}catch(e){entries.append(node('p','','Could not read saved reflections.'));}}
const row=node('div','dr-actions');const journalLink=node('a','dr-action jw-journal-link','View my journal');journalLink.href='#journal';row.append(save,cancel,journalLink);editor.append(field,row,status,entries);refresh();return el;}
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


/* Nourishing every part of myself — shared source data, native reflection cards. */
const nourishData=window.INNERDIVINE_NOURISH||{dimensions:[],practices:[]};
const nourishCards=nourishData.dimensions.flatMap(d=>d.cards);
const nourishPaths=[
 {id:'awareness',name:'Awareness',sanskrit:'Sākṣī Bhāva',title:'Return to myself',description:'Witness, connect and be.',count:nourishData.practices.length+' guided practices'},
 ...nourishData.dimensions.map(d=>({...d,count:d.cards.length+' wisdom reflections'})),
 {id:'wisdom',name:'Wisdom',sanskrit:'Prajñā',title:'Discover and live wisdom',description:'Explore the teachings of the Bhagavad Gītā.',count:gitaRows.length+' Gītā reflections'}
];
let nourishPath='',nourishTopic='',nourishCardId='',nourishPractice='',nourishStep=0;
function nourishHash(){
 const value=nourishPath?'nourish-'+nourishPath+(nourishPath==='awareness'?(nourishPractice?'/'+nourishPractice:''):(nourishTopic?'/'+nourishTopic+(nourishCardId?'/'+nourishCardId:''):'')):'nourish';
 history.replaceState(null,'',location.pathname+location.search+'#'+value);
}
function setNourishPath(id,topic='',cardId=''){
 if(id==='wisdom'){location.hash='gita';return;}
 nourishPath=nourishPaths.some(p=>p.id===id)?id:'';nourishTopic=topic;nourishCardId=cardId;nourishPractice=nourishPath==='awareness'&&nourishData.practices.some(p=>p[0]===topic)?topic:'';nourishStep=0;
 renderNourish();nourishHash();syncAreaNavigation();
}
function renderNourish(){
 const home=$('nourishHome'),detail=$('nourishDetail'),grid=$('nourishPaths');
 home.hidden=!!nourishPath;detail.hidden=!nourishPath;
 if(!nourishData.dimensions.length){grid.replaceChildren(node('p','','The wisdom collection is currently unavailable. Please refresh the page.'));return;}
 if(!nourishPath){
  grid.replaceChildren();
  for(const p of nourishPaths){
   const b=node('button','nourish-path');b.type='button';b.dataset.path=p.id;
   const title=node('span','nourish-name',p.name),sanskrit=node('span','nourish-sanskrit',p.sanskrit),label=node('strong','nourish-path-title',p.title),description=node('span','nourish-path-description',p.description),count=node('span','nourish-count',p.count);
   b.append(title,sanskrit,label,description,count);b.addEventListener('click',()=>{setNourishPath(p.id);if(p.id!=='wisdom')revealNourish('nourishDetail');});grid.append(b);
  }
  return;
 }
 const p=nourishPaths.find(d=>d.id===nourishPath);if(!p){nourishPath='';renderNourish();return;}
 $('nourishDimension').value=nourishPath;$('nourishTitle').textContent=p.name+' · '+p.sanskrit;$('nourishDescription').textContent=p.description;
 $('nourishTopics').hidden=p.id==='awareness';$('nourishWorkspace').hidden=p.id==='awareness';$('nourishPractices').hidden=p.id!=='awareness';
 if(p.id==='awareness'){renderNourishPractices();return;}
 if(!p.topics.some(t=>t.id===nourishTopic))nourishTopic=p.topics[0].id;
 const topic=p.topics.find(t=>t.id===nourishTopic),cards=p.cards.filter(c=>c.topic===nourishTopic);let i=cards.findIndex(c=>c.id===nourishCardId);if(i<0)i=0;
 const item=cards[i];nourishCardId=item.id;
 const tabs=$('nourishTopics');tabs.replaceChildren();
 p.topics.forEach(t=>{const b=button(t.title,()=>{nourishTopic=t.id;nourishCardId='';renderNourish();nourishHash();if(innerWidth<761)revealNourish('nourishWorkspace');});b.setAttribute('aria-pressed',String(t.id===nourishTopic));tabs.append(b);});
 const rail=$('nourishQuestions'),select=$('nourishQuestionSelect');rail.replaceChildren(node('p','nourish-rail-topic',topic.title));select.replaceChildren();
 function selectCard(id){nourishCardId=id;renderNourish();nourishHash();if(innerWidth<761)revealNourish('nourishReader');}
 cards.forEach(c=>{const b=button(c.question,()=>selectCard(c.id));b.className='dr-title';b.setAttribute('aria-current',String(c.id===item.id));rail.append(b);const option=node('option','',c.question);option.value=c.id;select.append(option);});
 select.value=item.id;select.onchange=()=>selectCard(select.value);
 const panel=nourishWisdomCard(item);
 const toolbar=node('div','nourish-reader-nav'),previous=button('← Previous',()=>selectCard(cards[i-1].id)),next=button('Next →',()=>selectCard(cards[i+1].id));
 previous.disabled=i===0;next.disabled=i===cards.length-1;toolbar.append(previous,node('span','','Reflection '+(i+1)+' of '+cards.length),next);panel.append(toolbar);
 $('nourishReader').replaceChildren(panel);
}
function revealNourish(id){const target=$(id);if(target)target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
function nourishWisdomCard(item){
 const panel=card(item,true);panel.classList.add('nourish-wisdom-card');
 panel.querySelector('h2').before(node('p','dr-card-tag',item.dimension+' · '+item.sanskrit));
 const wisdom=node('div','nourish-body'),source=node('section','nourish-source');
 const src=node('p','nourish-source-ref');
 if(item.sourceUrl&&/^https?:\/\//i.test(item.sourceUrl)){const a=node('a','',item.source);a.href=item.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';src.append(a);}else src.textContent=item.source;
 source.append(node('h3','','Wisdom from the texts'),src);
 if(item.verse?.length){const verse=node('p','nourish-verse',item.verse.join('\n'));verse.lang='sa';source.append(verse);}
 if(item.iast?.length){const roman=node('p','nourish-iast',item.iast.join('\n'));source.append(roman);}
 if(item.meaning)source.append(node('h4','','Meaning'),node('p','',item.meaning));
 const understand=node('section','nourish-block');understand.append(node('h3','','Understanding in daily life'),node('p','',item.wisdom));
 const deepen=node('section','nourish-block');deepen.append(node('h3','','Make it personal'));const list=node('ul','nourish-list');item.deep.forEach(q=>list.append(node('li','',q)));deepen.append(list);
 wisdom.append(source,understand,deepen);
 if(item.affirmation){const affirm=node('section','nourish-insight');affirm.append(node('h3','','Affirm'),node('p','',item.affirmation));wisdom.append(affirm);}
 const live=node('section','nourish-insight');live.append(node('h3','','Live it'),node('p','',item.live));wisdom.append(live);
 panel.querySelector('.dr-intention').replaceWith(wisdom);
 return panel;
}
function renderNourishPractices(){
 const host=$('nourishPractices');host.replaceChildren();
 const practice=nourishData.practices.find(p=>p[0]===nourishPractice);
 if(!practice){
  const grid=node('div','nourish-practice-grid');
  for(const p of nourishData.practices){const b=node('button','nourish-path');b.type='button';b.append(node('strong','nourish-path-title',p[1]),node('span','nourish-path-description',p[2]));b.addEventListener('click',()=>{nourishPractice=p[0];nourishStep=0;renderNourishPractices();nourishHash();revealNourish('nourishPractices');});grid.append(b);}host.append(grid);return;
 }
 const steps=practice[3],step=steps[nourishStep],panel=node('article','dr-card nourish-guided');
 panel.append(button('← All practices',()=>{nourishPractice='';nourishStep=0;renderNourishPractices();nourishHash();}),node('p','dr-card-tag',practice[1]),node('h2','',step[0]),node('p','dr-question',step[1]));
 const nav=node('div','nourish-reader-nav'),prev=button('← Previous',()=>{nourishStep--;renderNourishPractices();}),next=button(nourishStep===steps.length-1?'Finish':'Continue →',()=>{if(nourishStep===steps.length-1){nourishPractice='';nourishStep=0;nourishHash();}else nourishStep++;renderNourishPractices();},true);
 prev.disabled=nourishStep===0;nav.append(prev,node('span','','Step '+(nourishStep+1)+' of '+steps.length),next);panel.append(nav,node('p','nourish-note','Move at your own pace. Stop whenever you wish.'));host.append(panel);
}
$('nourishBack').addEventListener('click',()=>{setNourishPath('');revealNourish('nourishHome');});
for(const path of nourishPaths){const option=node('option','',path.name);option.value=path.id;$('nourishDimension').append(option);}
$('nourishDimension').addEventListener('change',()=>setNourishPath($('nourishDimension').value));

const partsItem={id:'joywithin-inner-parts-v1',title:'Listening to a part of me',question:'What part of me is showing up today?',category:'Inner parts reflection'};
function renderParts(){
 const panel=card(partsItem,true);panel.classList.add('jw-parts-card');
 const questions=node('section','jw-parts-questions');
 questions.append(node('h3','','Explore what feels relevant'));
 const prompts=node('ul','');
 ['What am I noticing about this part — a feeling, thought, or urge?',
 'What might this part be trying to do for me, if anything?',
 'What seems important to this part right now?',
 'How might I respond with kindness, or simply give myself space?'].forEach(q=>prompts.append(node('li','',q)));
 questions.append(prompts,node('p','','There is no need to answer every question. Write whatever feels useful.'));
 panel.querySelector('.dr-intention').replaceWith(questions);
 $('jwPartsReader').replaceChildren(panel);
}
let journalEditing=null;
const journalTitle=$('jwJournalTitle'),journalText=$('jwJournalText'),journalSave=$('jwJournalSave'),journalCancel=$('jwJournalCancel'),journalStatus=$('jwJournalStatus');
function journalContext(){
 const map=new Map();
 for(const item of [...allExploreItems(),...customItems(),...nourishCards,partsItem])map.set(item.id,item);
 try{const log=JSON.parse(localStorage.getItem('innerDivinePracticeLogV1')||'[]');if(Array.isArray(log))for(const record of log){if(record.affirmationId&&record.title&&!map.has(record.affirmationId))map.set(record.affirmationId,{title:record.title,category:'Affirmation reflection'});}}catch(e){}
 return map;
}
function resetJournalEditor(){
 journalEditing=null;journalTitle.value='';journalText.value='';journalSave.textContent='Save reflection';journalCancel.hidden=true;$('jwJournalEditorTitle').textContent='Write what is on your mind';
}
function renderJournal(){
 const host=$('drSavedEntries');host.replaceChildren();
 try{
  const context=journalContext(),list=read().filter(n=>n&&n.kind!=='reflection-prompt'&&typeof n.text==='string'&&n.text.trim()).sort((a,b)=>String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||'')));
  $('jwJournalCount').textContent=list.length===0?'Your saved reflections will appear here.':list.length+' saved '+(list.length===1?'reflection':'reflections');
  for(const note of list){
   const item=context.get(note.affirmationId),title=note.title||item?.title||(note.affirmationId==='joywithin-journal'?'Personal reflection':'Affirmation reflection'),category=note.source||item?.category||(item?.dimension?'Wisdom reflection':note.affirmationId==='joywithin-journal'?'My Journal':'Reflection');
   const el=entry(note,item,renderJournal,n=>{
    journalEditing=n.id;journalTitle.value=n.title||item?.title||'';journalText.value=n.text;journalSave.textContent='Save changes';journalCancel.hidden=false;$('jwJournalEditorTitle').textContent='Edit reflection';journalStatus.textContent='';journalText.focus();$('jwJournalText').scrollIntoView({block:'center',behavior:'smooth'});
   });
   el.prepend(node('h4','jw-entry-title',title),node('p','jw-entry-source',category));
   const prompt=note.question||item?.question;if(prompt)el.querySelector('time').after(node('p','jw-entry-prompt',prompt));
   if(item&&nourishCards.includes(item)){const d=nourishData.dimensions.find(d=>d.cards.includes(item));const link=node('a','gita-reflection-link','Revisit wisdom');link.href='#nourish-'+d.id+'/'+item.topic+'/'+item.id;el.append(link);}
   host.append(el);
  }
 }catch(e){$('jwJournalCount').textContent='Could not read saved reflections. Your existing data was not changed.';}
}
journalSave.addEventListener('click',()=>{
 const value=journalText.value.trim();if(!value){journalStatus.textContent='Write a reflection first.';journalText.focus();return;}
 const title=journalTitle.value.trim(),now=new Date().toISOString();
 try{
  if(journalEditing&&!read().some(x=>x.id===journalEditing))throw Error('This reflection no longer exists');
  const id=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  write(all=>journalEditing?all.map(x=>x.id===journalEditing?{...x,title:title||x.title||'Personal reflection',text:value,updatedAt:now}:x):[...all,{id,affirmationId:'joywithin-journal',title:title||'Personal reflection',source:'My Journal',text:value,createdAt:now,updatedAt:now}]);
  resetJournalEditor();journalStatus.textContent='Saved in My Journal on this device.';renderJournal();
 }catch(e){journalStatus.textContent='Could not save. Your writing is still here. Please check browser storage.';}
});
journalCancel.addEventListener('click',()=>{resetJournalEditor();journalStatus.textContent='Edit canceled.';});
function renderStart(){const item={...dailyItems[todayIndex()],category:'Daily reflection'};$('drTodayReader').replaceChildren(promptReader(item));}
$('drRelease').addEventListener('click',()=>{
 const field=$('drFreeWriting');
 if(!field.value || !confirm('Release this writing without saving it?'))return;
 field.value='';
 $('drReleaseStatus').textContent='Your writing has been cleared.';
 field.focus();
});
$('drFreeWriting').addEventListener('input',()=>{$('drReleaseStatus').textContent='';});
const areas={start:'Reconnect',understand:'Understand',nourishing:'Nourish',express:'Express'};
function activeArea(){
 if(mode==='journal')return '';
 if(mode==='nourish')return nourishPath==='awareness'?'start':'nourishing';
 if(mode==='explore'&&(location.hash==='#gita'||location.hash.startsWith('#gita-')))return 'nourishing';
 if(mode==='write'||mode==='express'||(mode==='emotions'&&location.hash==='#release'))return 'express';
 if(['understand','explore','journey','parts','emotions'].includes(mode))return 'understand';
 return mode==='nourishing'?'nourishing':'start';
}
function syncAreaNavigation(){
 const area=activeArea(), groupView=Object.keys(areas).includes(mode), toolView=!groupView&&mode!=='journal';
 document.querySelectorAll('.jw-need-tabs [data-area]').forEach(a=>{if(a.dataset.area===area)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('jwToolBack').hidden=!toolView;$('jwContinue').hidden=!toolView;
 if(toolView&&area){const link=$('jwToolBackLink');link.href='#'+area;link.textContent='← Back to '+areas[area];const next=$('jwContinueBack');next.href='#'+area;next.textContent='← Other '+areas[area].toLowerCase()+' practices';}
}
function render(){
 const sections={start:'drStart',understand:'drUnderstand',nourishing:'drNourishing',express:'drExpress',parts:'drParts',journal:'drJournal',explore:'drExplore',journey:'drJourney',write:'drWrite',emotions:'drEmotions',nourish:'drNourish'};
 for(const [name,id] of Object.entries(sections))$(id).hidden=mode!==name;
 document.querySelectorAll('[data-jw-explore],[data-jw-journal]').forEach(link=>{const active=link.hasAttribute('data-jw-journal')?mode==='journal':mode!=='journal';link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 syncAreaNavigation();
 if(mode==='start'){renderStart();return;}if(mode==='journal'){renderJournal();return;}if(mode==='parts'){renderParts();return;}
 if(['understand','nourishing','express','emotions','write'].includes(mode))return;
 if(mode==='nourish'){renderNourish();return;}
 if(mode==='journey'){renderJourney();return;}
 renderExplore();
}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;render();}));window.addEventListener('storage',e=>{if(e.key===key)render();});
function openReflectionHash(){
 const fragment=location.hash.slice(1);
 if(fragment==='nourish'||fragment.startsWith('nourish-')){
  mode='nourish';const [path,topic,id]=fragment.slice(8).split('/');nourishPath='';render();setNourishPath(path||'',topic||'',id||'');return true;
 }
 if(['start','understand','nourishing','express','parts','journal','journey','explore','emotions','release','write'].includes(fragment)){
  mode=fragment==='release'?'emotions':fragment;
  if(fragment==='explore'&&promptCategory==='Bhagavad Gītā'){promptCategory='All Reflections';promptIndex=0;}
  render();
  return true;
 }
 if(gitaRows.length&&(fragment==='gita'||fragment.startsWith('gita-'))){
  mode='explore';promptCategory='Bhagavad Gītā';
  const target=gitaRows.findIndex(row=>row.id===fragment.slice(5));promptIndex=target<0?0:target;view='panel';
  render();
  return true;
 }
 return false;
}
const siteNav=document.querySelector('.site-nav');
const syncReflectionHeader=()=>{if(siteNav)document.documentElement.style.setProperty('--id-global-nav-height',Math.ceil(siteNav.getBoundingClientRect().height)+'px');};
syncReflectionHeader();window.addEventListener('resize',syncReflectionHeader,{passive:true});if(siteNav&&typeof ResizeObserver!=='undefined')new ResizeObserver(syncReflectionHeader).observe(siteNav);
window.addEventListener('hashchange',()=>{if(openReflectionHash())requestAnimationFrame(()=>$('dailyReflections').scrollIntoView({block:'start',behavior:'auto'}));});
if(!openReflectionHash())render();
})();