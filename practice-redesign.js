
/* Content-preserving focused browsing for InnerDivine Daily Practice. */
(function(){
  'use strict';
  const within=document.querySelector('#selfSection .self-affirmation-grid');
  const more=document.querySelector('#customSection .grid-2');
  if(within&&more){
    for(const number of ['16','17']){
      const item=[...more.querySelectorAll(':scope > article.card')].find(card=>{
        const marker=card.querySelector('.core-number');
        return marker&&marker.textContent.trim()===number;
      });
      if(!item)continue;
      item.classList.add('within-health-card');
      const topic=document.createElement('p');
      topic.className='card-topic';
      topic.textContent='Health & Well-being';
      const heading=item.querySelector('h3');
      if(heading)item.insertBefore(topic,heading);
      within.appendChild(item);
    }
  }
  if(within){
    within.querySelectorAll(':scope > article.self-theme-card').forEach(card=>{
      const reflection=card.querySelector(':scope > .self-reflection-block');
      if(!reflection)return;
      const details=document.createElement('details');
      details.className='within-reflection-details';
      const summary=document.createElement('summary');
      summary.textContent='Read deeper reflection';
      reflection.replaceWith(details);
      details.append(summary,reflection);
    });
  }
  const groups=[
    {container:document.querySelector('#coreSection .core-cards-section'),label:'Foundational affirmations'},
    {container:document.querySelector('#customSection'),label:'Additional affirmations'},
    {container:document.querySelector('#selfSection .self-affirmations-section'),label:'Affirmations within me'}
  ];
  groups.forEach((group,i)=>{
    // Universal Affirmations retain their original seven-card two-column presentation.
    if(i===0)return;
    const root=group.container;
    if(!root)return;
    const grid=i===2?within:root.querySelector('.grid-2');
    if(!grid)return;
    const cards=[...grid.children].filter(c=>c.matches('article.card'));
    if(!cards.length)return;
    grid.classList.add('focus-library-grid');
    if(!grid.id)grid.id='innerdivine-focus-library-'+(i+1);
    const jump=document.createElement('div');jump.className='library-jump';
    const label=document.createElement('label');
    const select=document.createElement('select');
    select.id='affirmation-select-'+(i+1);
    label.htmlFor=select.id;
    label.textContent='Choose an affirmation';
    cards.forEach((card,n)=>{
      const title=(card.querySelector('h3')?.textContent||'Affirmation '+(n+1)).trim();
      const option=document.createElement('option');
      option.value=String(n);
      option.textContent=title;
      select.appendChild(option);
    });
    jump.append(label,select);
    if(i===0){
      const header=document.createElement('header');
      header.className='core-library-toolbar';
      const left=document.createElement('div');
      left.className='core-library-title';
      const kicker=root.querySelector(':scope > .page-kicker');
      const heading=root.querySelector(':scope > h2');
      if(kicker){kicker.textContent='SEVEN FOUNDATIONAL AFFIRMATIONS';left.appendChild(kicker);}
      if(heading){heading.textContent='Universal Affirmations';left.appendChild(heading);}
      const hint=document.createElement('p');
      hint.className='core-library-caption';
      hint.textContent='Choose one affirmation to read and reflect on.';
      left.appendChild(hint);
      header.append(left,jump);
      grid.before(header);
    }else{
      grid.before(jump);
    }
    const pager=document.createElement('nav');pager.className='affirmation-pager';pager.setAttribute('aria-label',group.label+' navigation');
    const count=document.createElement('span');count.className='affirmation-page-count';count.setAttribute('aria-live','polite');
    const previous=document.createElement('button');previous.type='button';previous.textContent='← Previous';previous.setAttribute('aria-controls',grid.id);
    const next=document.createElement('button');next.type='button';next.textContent='Next affirmation →';next.setAttribute('aria-controls',grid.id);
    pager.append(count,previous,next);grid.after(pager);
    let index=0;
    function show(n,fromClick){
      index=Math.max(0,Math.min(cards.length-1,n));
      cards.forEach((card,k)=>{card.hidden=k!==index;});
      select.value=String(index);
      count.textContent=(index+1)+' of '+cards.length;
      previous.disabled=index===0;
      next.disabled=index===cards.length-1;
      if(fromClick)grid.scrollIntoView({behavior:'smooth',block:'start'});
    }
    select.addEventListener('change',()=>show(Number(select.value),true));
    previous.addEventListener('click',()=>show(index-1,true));
    next.addEventListener('click',()=>show(index+1,true));
    show(0,false);
  });
})();
