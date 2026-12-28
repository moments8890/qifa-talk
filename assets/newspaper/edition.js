(() => {
'use strict';
if(!window.qifaEdition || !document.getElementById('paper-style')?.sheet)return;
const {page:pageKey,base}=document.getElementById('edition').dataset;
const lang=document.documentElement.lang;
const en=Number(lang==='en');
const dateLocale=lang==='zh-Hant'?'zh-TW':en?'en-US':'zh-CN';
const {events:records, donation:zeffy}=window.qifaEdition;
const byId=Object.fromEntries(records.map(e=>[e.id,e]));
const scheduleEvents=records.filter(e=>e.future).sort((a,b)=>
 (a.date||a.month+'-99').localeCompare(b.date||b.month+'-99') || a.id.localeCompare(b.id));
const current=scheduleEvents.find(e=>e.date);
const archive=records.filter(e=>!e.future);
const archivePage=6;
const app=document.createElement('div'),pane=document.createElement('dialog');
app.id='issue';
pane.setAttribute('aria-labelledby','heading');
const $=s=>app.querySelector(s);
const routes={top:'/',upcoming:'/upcoming/',past:'/past/',about:'/about/'};
const issue=pageKey.startsWith('issue-')?byId[pageKey.slice(6)]:null;
if(!issue&&!Object.hasOwn(routes,pageKey))return;
const section=issue?(issue.future?'upcoming':'past'):pageKey;
let theme='all',query='',limit=archivePage,sort='pick';
const local=path=>base+(en?'/en':lang==='zh-Hant'?'/zh-hant':'')+path;
function link(key){
 const [page,anchor]=key.split('/');
 const path=page===pageKey&&issue?issue.route:routes[page];
 return local(path)+(anchor?'#'+anchor:'');
}
const revision=new URL(document.getElementById('edition').src).search;
const asset=name=>base+'/assets/images/'+encodeURIComponent(name)+(name.endsWith('.jpg')?revision:'');
const heading=e=>!en&&e.name[0]==='Life Coach 大揭秘'?'<span lang="en">Life Coach</span> 大揭秘':title(e);
function hydrate(root){
 root.querySelectorAll('img[data-img]:not([src])').forEach(img=>{img.src=asset(img.dataset.img)});
}
const t=(zh,eng)=>en?eng:zh;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const issueHref=e=>esc(local(e.route));

const act=(id,label,cls='')=>`<button class="${cls}" data-do="${id}">${label}</button>`;

const kinds={all:['全部','All'],debate:['辩论','Debate'],talk:['分享与讨论','Talks'],walk:['体验','Outings'],film:['电影','Films']};
const tag=e=>kinds[e.group][en];
const weekday=date=>new Date(date+'T12:00:00').toLocaleDateString(dateLocale,{weekday:'short'});
const pretty=e=>new Date(e.date+'T12:00:00').toLocaleDateString(dateLocale,{month:'long',day:'numeric',year:'numeric'});
const eventDate=(e,front=false)=>{
 const short=new Date(e.date+'T12:00:00').toLocaleDateString(dateLocale,{year:'numeric',month:'numeric',day:'numeric'});
 const compactDate=front?`<b>${e.date.slice(5).replace('-','.')}</b>${weekday(e.date)}${e.hour?' '+esc(e.hour):''}`:short;
 return `<time datetime="${e.date}"><span>${pretty(e)}${front?' · '+weekday(e.date):''}</span><span class="${front?'month-day':'short-date'}">${compactDate}</span>${front?'':' · '+weekday(e.date)}</time>`;
};
const title=e=>esc(e.name[en]);
const venue=e=>esc(e.place[en]);

const art=e=>e.image?`<img data-img="${e.image}" alt="${title(e)}" decoding="async">`:`<div class="typecover"><small>QIFA TALK　/　${e.id}</small><strong>${title(e)}</strong><span>${tag(e)}</span></div>`;
const poster=e=>!e.image?art(e):`<button class="poster" data-do="zoom:${e.id}" aria-label="${t('放大海报','View poster')}">${art(e)}${cut('expand')}</button>`;
const monthName=key=>new Date(key+'-01T12:00:00').toLocaleDateString(dateLocale,{month:'long',year:'numeric'});
const pen=`<svg viewBox="0 0 234 120" preserveAspectRatio="none" aria-hidden="true" class="inkloop">
 <path d="M186 10C139 3 9 3 6 61C3 109 59 114 153 110C214 108 231 93 229 51C226 8 187 2 79 10" stroke-width="3.6"/>
 <path d="M120 6C42 5 2 22 8 73C15 118 93 118 180 105C225 100 236 78 226 37C217 4 149 2 89 10" stroke-width="1.4"/>
 </svg>`;
const icons={
 host:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
 when:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18M7 15h3m2 0h3M7 18h3"/>',
 where:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 heart:'<path d="M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z"/>',
 expand:'<path d="M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7"/>'
};
const cut=name=>`<svg class="cut" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[name]}</svg>`;

const curated=['058','051','056','040','054','057','046','036','032','049','021','068'];
function shelf(){
 const controls=Object.keys(kinds).map(k=>`<button data-do="filter:${k}" aria-pressed="${k===theme}">${kinds[k][en]}</button>`).join('')
 return `<section id="archive" class="event-shelf">
  <h1 class="folio-title">${t('往期活动','Event archive')}</h1>
  <aside class="shelfhead" aria-label="${t('筛选往期活动','Archive filters')}">
   <label>
    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M12 12l6 6"/></svg>
    <input type="search" id="search" placeholder="${t('搜索','Search')}" aria-label="${t('搜索话题、地点或期号','Search topic, venue or issue')}" value="${esc(query)}">
   </label>
   <button class="filter-open" data-do="toggle-filters" aria-expanded="false" aria-controls="archive-order archive-themes">${t('筛选','Filters')}</button>
   <div id="archive-order" class="sort" role="group" aria-label="${t('排序','Order')}">
    <button data-do="pick">${t('编辑选读','Picks')}</button>
    <button data-do="newest">${t('最近举办','Latest')}</button>
   </div>
   <div id="archive-themes" class="filters" role="group" aria-label="${t('活动类别','Categories')}">${controls}</div>
   ${calendarButton()}
   <section class="event-calendar" aria-label="${t('活动日历','Event calendar')}"></section>
   ${current?nextListing(current):''}
  </aside>
  <div id="covers"></div>
 </section>`
}
// Both shelves share the cover, issue line, date and title. Only the details vary.
function eventCard(e){
 const when=e.date||e.month
 const date=e.date?e.date.replaceAll('-','.'):tentativeMonth(e)
 const category=e.future?listingKind(e):tag(e)
 const extra=e.future?(e.date?weekday(e.date):listingStatus(e)):''
 const hours=[extra,esc(e.hour||'')].filter(Boolean).join(' · ')
 const place=e.future?venue(e):''
 const cover=e.image?art(e):`<div class="typecover"><small>QIFA TALK / ${e.id}</small><strong>${title(e)}</strong></div>`
 const accessible=[e.id,category,title(e),e.date?pretty(e):date,hours,place].filter(Boolean).join(' · ')
 return `<a class="volume" href="${issueHref(e)}" title="${title(e)}" aria-label="${accessible}">
  <div class="plate" aria-hidden="true">${cover}</div>
  <small><span>${e.id} / ${category}</span><time datetime="${when}">${date}</time></small>
  <strong>${title(e)}</strong>
  ${hours?`<span class="event-hours">${hours}</span>`:''}
  ${place?`<span class="event-venue">${place}</span>`:''}
 </a>`
}
function nextListing(e){
 return `<section class="next-listing">
  <h2>${t('下期预告','Up next')}</h2>
  <a href="${issueHref(e)}">${title(e)}</a>
  <p>${pretty(e)}${e.hour?' · '+esc(e.hour):''}</p>
  <p>${venue(e)}</p>
  <a class="archive-link" href="${link('upcoming')}">${t('近期活动','Upcoming')} →</a>
 </section>`
}

function matchingIssues(){
 const search=query.trim().toLowerCase()
 const sorted=sort==='pick'?[...curated.map(id=>byId[id]),...archive.filter(e=>!curated.includes(e.id))]:archive
 const hits=sorted.filter(e=>e&&!e.future&&(theme==='all'||e.group===theme)&&
  [e.id,...e.name,...e.place,window.qifaEdition.aliases?.[e.id]].join(' ').toLowerCase().includes(search))
 const exact=hits.find(e=>e.id.toLowerCase()===search)
 return exact?[exact]:hits
}
// A month can contain events without a day. Only full dates get a day button.
const eventMonth=e=>e.date?.slice(0,7)||e.month
const archiveDates={month:'',period:''}
const upcomingDates={month:'',period:''}
const activeDates=()=>pageKey==='past'?archiveDates:upcomingDates
function calendarButton(){
 return `<button class="calendar-open" data-do="open-calendar" aria-haspopup="dialog">${cut('when')}${t('日历','Calendar')}</button>`
}
function calendarResults(events,state){
 const period=state.period
 if(!period)return {visible:events,chip:''}
 const byMonth=period.length===7
 const visible=events.filter(e=>byMonth?eventMonth(e)===period:e.date===period)
 const label=byMonth?monthName(period):pretty(visible[0])
 const chip=`<button class="clear-date" data-do="clear-date" aria-label="${t('清除日期筛选','Clear date filter')} · ${label}">${label}　×</button>`
 return {visible,chip}
}
function calendarMarkup(hits,state){
 const months=[...new Set(hits.map(eventMonth).filter(Boolean))].sort()
 if(!months.includes(state.month))state.month=(state===upcomingDates?months[0]:months.at(-1))||''
 if(!state.month)return ''
 const index=months.indexOf(state.month)
 const step=(amount,label,arrow)=>`<button type="button" data-do="turn:${amount}" aria-label="${label}" ${months[index+amount]?'':'disabled'}>${arrow}</button>`
 const first=new Date(state.month+'-01T12:00:00')
 const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
 const dayLabels=en?['M','T','W','T','F','S','S']:[...'一二三四五六日']
 const days=Array.from({length:count},(_,i)=>{
  const date=state.month+'-'+String(i+1).padStart(2,'0')
  const events=hits.filter(e=>e.date===date)
  if(!events.length)return `<span>${i+1}</span>`
  const names=events.map(title).join(' · ')
  return `<button data-do="day:${date}" aria-label="${pretty(events[0])} · ${names}" title="${names}" ${state.period===date?'aria-current="date"':''}>${i+1}${pen}</button>`
 })
 const options=months.map(m=>`<option value="${m}" ${m===state.month?'selected':''}>${monthName(m)}</option>`).join('')
 return `<div class="month-bar">
  ${step(-1,t('上一个有活动的月份','Previous month with events'),'‹')}
  <select aria-label="${t('选择月份','Choose month')}">${options}</select>
  ${step(1,t('下一个有活动的月份','Next month with events'),'›')}
 </div>
 <div class="date-grid">${dayLabels.map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat((first.getDay()+6)%7)}${days.join('')}</div>
 <button class="calendar-month" data-do="month">${t('查看本月活动','View this month')} →</button>`
}

function renderCalendar(hits){
 const calendar=$('.event-calendar')
 calendar.innerHTML=calendarMarkup(hits,activeDates())
 calendar.hidden=!calendar.innerHTML
 $('.calendar-open').hidden=calendar.hidden
 if(pane.open&&pane.classList.contains('calendar-picker')){
  pane.querySelector('.event-calendar').innerHTML=calendar.innerHTML
 }
}
function applyCalendarFilter(period,keepPosition=false){
 activeDates().period=period
 if(pageKey==='past'){
  limit=archivePage
  drawShelf(keepPosition)
 }else drawSchedule()
}
function changeCalendarMonth(next,focus){
 activeDates().month=next
 if(pane.open)renderCalendar(pageKey==='past'?matchingIssues():scheduleEvents)
 else applyCalendarFilter(next,true)
 const root=pane.open?pane:app
 const button=root.querySelector(focus)
 const target=button?.disabled?root.querySelector('.event-calendar select'):button
 target?.focus({preventScroll:true})
}
function calendarAction(id,key){
 if(id==='open-calendar'){
  showPane(t('活动日历','Event calendar'),`<div class="event-calendar">${$('.event-calendar').innerHTML}</div>`,'calendar-picker')
 }else if(id==='turn'){
  const menu=(pane.open?pane:app).querySelector('.event-calendar select')
  const next=menu.options[menu.selectedIndex+Number(key)]
  if(next)changeCalendarMonth(next.value,`[data-do="turn:${key}"]`)
 }else if(['month','day','clear-date'].includes(id)){
  const period=id==='clear-date'?'':id==='month'?activeDates().month:key
  if(pane.open)pane.close()
  applyCalendarFilter(period)
  const target=period?$('.clear-date'):$('.calendar-open').offsetWidth?$('.calendar-open'):$('.event-calendar select')
  if(target?.getBoundingClientRect().top<0)target.scrollIntoView({block:'start'})
  target?.focus({preventScroll:true})
 }else return false
 return true
}
document.addEventListener('change',ev=>{
 if(ev.target.matches('.event-calendar select'))changeCalendarMonth(ev.target.value,'.event-calendar select')
})

// Keep the cards above the fold mounted. Replacing them can reset the scroll
// offset while their posters load, especially on a long mobile list.
function appendCards(grid,events,button,keyboard){
 const top=window.scrollY
 const start=grid.childElementCount
 grid.insertAdjacentHTML('beforeend',events.map(eventCard).join(''))
 hydrate(grid)
 if(keyboard)grid.children[start]?.focus({preventScroll:true})
 else if(document.activeElement===button)button.blur()
 if(window.scrollY!==top)window.scrollTo({top,behavior:'instant'})
}

function moreIssues(button,keyboard){
 const {visible}=calendarResults(matchingIssues(),archiveDates)
 const grid=$('#covers .covergrid')
 const start=grid.childElementCount
 limit=Math.min(start+archivePage,visible.length)
 appendCards(grid,visible.slice(start,limit),button,keyboard)
 if(limit===visible.length)button.closest('.tail').remove()
}

function drawShelf(keepPosition=false){
 const list=$('#covers')
 if(!keepPosition && list.getBoundingClientRect().top<0)$('#archive').scrollIntoView({block:'start'})
 const filterMenu=$('.filter-open')
 filterMenu.textContent=theme!=='all'?kinds[theme][en]:sort==='newest'?t('最近举办','Latest'):t('筛选','Filters')
 const hits=matchingIssues()
 renderCalendar(hits)
 const {visible,chip}=calendarResults(hits,archiveDates)

 list.innerHTML=`${chip}<div class="covergrid">${visible.slice(0,limit).map(eventCard).join('')}</div>
   <div class="tail" aria-live="polite">${visible.length?'':t('没有匹配的活动。','No matching events.')}
   ${visible.length>limit?act('more',t('查看更多','Show more')+' ↓','textlink'):visible.length?'':act('reset',t('查看全部','Clear filters'),'textlink')}</div>`;
 app.querySelectorAll('.sort button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do===sort)));
 hydrate(list);
}
function showPane(heading,content,cls=''){
 pane.className=cls;
 pane.innerHTML=`<button class="close" aria-label="${t('关闭','Close')}" data-do="close">×</button><h2 id="heading">${heading}</h2>${content}`;
 hydrate(pane);
 if(!pane.open)pane.showModal();
 pane.scrollTop=0; pane.querySelector('.close').focus({preventScroll:true});
}

function routeLabels(){
 return {top:t('首页','Home'),upcoming:t('近期活动','Upcoming'),past:t('往期活动','Archive'),about:t('关于我们','About')};
}

function aboutStory(){
 const values=[
  [t('开放','Openness'),t('无论背景和经历如何，都欢迎你带着自己的看法加入讨论。','Whatever your background, your perspective is welcome here.')],
  [t('尊重','Respect'),t('可以质疑一个观点，也请听对方把理由讲完。','Question an idea and give the person who offered it time to explain.')],
  [t('好奇','Curiosity'),t('遇到陌生的领域，从一句“为什么”开始。','When a subject is new to us, we start by asking why.')],
  [t('连接','Connection'),t('在一次次交谈中，慢慢认识一个观点背后的人。','Over time, we get to know the person behind an opinion.')]
 ];
 return `<article class="about-page">

  <div class="about-story">
   <div class="story-column">${aboutCopy()}</div>
   <section class="story-values">
    <h2>${t('我们的价值观','Our values')}</h2>
    <dl>${values.map(([name,detail],i)=>`<div><dt><i aria-hidden="true">0${i+1}</i>${name}</dt><dd>${detail}</dd></div>`).join('')}</dl>
   </section>
  </div>
 </article>`;
}
function aboutPurpose(){
 return `<section class="about-purpose">
  <h2>${t('<span>我们相信：有质量的对话，</span><span>能让人看见更广阔的世界。</span>','We believe that meaningful conversations help us see a wider world.')}</h2>
  <p>${t('通过结构化讨论、辩论及社区对话，推动公众教育和公民参与。','We promote public education and civic engagement through structured discussions, debates and community dialogue.')}</p>
  <div class="about-registration">
   <strong>QIFA TALK · ${t('501(c)(3) 公益组织','501(c)(3) nonprofit')}</strong>
   <span>${t('2025 年 12 月 30 日于华盛顿州登记成立','Incorporated in Washington State on December 30, 2025')}</span>
  </div>
 </section>`;
}
function folioHead(label,tools='',cls=''){
 return `<div class="folio-head ${cls}"><h1 class="folio-title"><span aria-hidden="true">✳</span>${label}</h1>${tools}</div>`;
}
function listingKind(e){
 if(e.kind?.[0]==='讨论')return t('讨论','Discussion');if(e.kind?.[0]==='科普/讨论')return t('科普与讨论','Talk & discussion');
 return e.group==='film'?t('观影与讨论','Film club'):e.group==='walk'?t('户外体验','Outing'):tag(e);
}
function listingStatus(e){
 return !e.date?t('日期待确认','Date TBC'):'';
}

function upcoming(){
 const events=scheduleEvents
 if(!events.length)return noEvents()
 return `<section class="schedule">
  ${folioHead(t('近期活动','Upcoming events'))}
  <div class="diary event-shelf">
   <div class="schedule-list">
    <div class="date-filter"></div>
    <div class="covergrid" id="agenda-covers" aria-live="polite"></div>
    <div class="tail"><button type="button" class="textlink" data-do="toggle-agenda" aria-controls="agenda-covers" aria-expanded="false" hidden></button></div>
   </div>
   <aside class="datebooks" aria-label="${t('活动月历','Event calendar')}">
    ${calendarButton()}
    <div class="event-calendar"></div>
    ${events.some(e=>!e.date)?`<p class="date-note">${t('红圈标出已确定的日期。本月列表也包含日期待定的活动。','Circles mark confirmed dates. The monthly list also includes events awaiting a date.')}</p>`:''}
    ${joinControls()}
   </aside>
  </div>
 </section>`
}

function tentativeMonth(e){
 if(!e.month)return listingStatus(e)
 const month=Number(e.month.slice(5,7))
 return en?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month-1]:month+'月'
}

const agendaLimit=3
function drawSchedule(){
 if(!scheduleEvents.length)return
 const {visible,chip}=calendarResults(scheduleEvents,upcomingDates)
 const grid=$('#agenda-covers')
 const toggle=$('[data-do="toggle-agenda"]')
 const canExpand=!upcomingDates.period&&visible.length>agendaLimit
 $('.date-filter').innerHTML=chip
 const cards=canExpand?visible.slice(0,agendaLimit):visible
 grid.innerHTML=cards.map(eventCard).join('')
 hydrate(grid)
 toggle.hidden=!canExpand
 setAgendaToggle(toggle,false)
 renderCalendar(scheduleEvents)
}

function setAgendaToggle(button,expanded){
 button.setAttribute('aria-expanded',String(expanded))
 button.textContent=expanded?t('收起 ↑','Show less ↑'):t('展开更多 ↓','Show more ↓')
}

function toggleAgenda(button,keyboard){
 const grid=$('#agenda-covers')
 const expand=button.getAttribute('aria-expanded')!=='true'
 if(expand)appendCards(grid,scheduleEvents.slice(agendaLimit),button,keyboard)
 else{
  while(grid.childElementCount>agendaLimit)grid.lastElementChild.remove()
  button.scrollIntoView({block:'nearest'})
 }
 setAgendaToggle(button,expand)
}

function frontAction(id,key){

 if(id==='support'){
  showPane(t('支持启发说','Support Qifa Talk'),`
   <p>${t('你的捐款支持在西雅图举办的中文讨论与辩论活动。参加活动无需捐款。','Your gift supports Chinese-language conversations and debates in Seattle. You can take part without donating.')}</p>
   <img class="qr" data-img="zeffy-donation.png" alt="${t('Zeffy 捐款二维码','Zeffy donation QR code')}">
   <a class="cta" target="_blank" rel="noopener" href="${zeffy}">${t('通过 Zeffy 捐款','Donate via Zeffy')} ↗</a>
   <p class="registration-info">QIFA TALK · 501(c)(3) · EIN 41-3373140</p>`,'community-modal');
  return true;
 }
 if(!['filter','pick','newest','reset'].includes(id))return false;
 limit=archivePage;
 if(id==='filter'||id==='reset'){archiveDates.period='';archiveDates.month=''}
 if(id==='filter')theme=key;
 if(id==='pick'||id==='newest')sort=id;
 if(id==='reset'){theme='all';query='';$('#search').value=''}
 document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do==='filter:'+theme)));
 drawShelf();
 return true;
}

// The original discussion outline has a short heading, then themes and their prompts.
function discussionOutline(copy){
 if(!copy?.[0]?.[0].match(/^讨论内容[：:]?$/))return null;
 const groups=[];
 for(const line of copy.slice(1)){
  if(/^[^｜]{1,6}｜/.test(line[0])){
   const parts=line[en].match(/^(.+?)(?:｜|: )(.+)$/);
   if(!parts)return null;
   groups.push({label:parts[1],subject:parts[2],questions:[]});
  }else if(groups.length){
   groups.at(-1).questions.push(line[en]);
  }else return null;
 }
 if(!groups.length||groups.some(group=>!group.questions.length))return null;
 const blocks=groups.map(group=>`<section class="discussion-group">
  <h3><span>${esc(group.label)}</span><strong>${esc(group.subject)}</strong></h3>
  <ul>${group.questions.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>
 </section>`);
 const split=blocks.length===4;
 return {
  lead:`<div class="story-body discussion"><h2>${esc(copy[0][en].replace(/[：:]$/,''))}</h2>${blocks.slice(0,split?2:blocks.length).join('')}</div>`,
  rest:split?`<div class="discussion-rest">${blocks.slice(2).join('')}</div>`:''
 };
}
// Prefer phrase boundaries when a headline no longer fits on one line.
// Store only break hints. All words still come from the event record.
const phraseEnd={
 '001':'追求','002':'应不应该','003':'虚拟恋人','004':'理性选择','005':'功利主义',
 '007':'警察系统','009':'关于感恩','011':'应当为','012':'流放荒岛','013':'时间与我',
 '014':'精神疾病','015':'非单偶制','016':'设立','017':'抽象：','019':'功利主义',
 '020':'不爱就分开','021':'削弱了','024':'· ','027':'战争：','029':'自己的孩子',
 '030':'启蒙：','032':'间隔年：','034':'社区安全','035':'移民法历史','037':'echos ',
 '040':'亲密关系中','042':'重开局：','043':'性别，','044':'活动：','045':'世界大战',
 '049':'图书','051':'西雅图｜','052':'亲密关系','053':'Made Simple ','054':'西雅图｜',
 '055':'一棵树','056':'作品','057':'角度','058':'《红楼梦》','059':'中美','060':'世界大战',
 '061':'未知探索局 ','064':'基督','065':'大法官：','066':'——','067':'旅行：','069':'黄仁勋：','071':'旅行：','075':'焦虑，'
};
const deckCues={
 '017':['','A Chinese Online Subculture'],'022':['从基督','The History'],
 '027':['','The Art of'],'030':['','Democracy and'],'032':['','Escaping'],
 '041':['施特劳斯','Strauss,'],'042':['','Waiting for'],'050':['聊聊我们的',''],
 '062':['气候变化','Climate Change'],'066':['从文学','Understanding'],
 '070':['从Chinatown','Chinatown and']
};
function headlines(e){
 const full=e.name[en];
 const cue=deckCues[e.id]?.[en];
 const at=cue?full.indexOf(cue):-1;
 const main=at>0?full.slice(0,at).replace(/(?:[：:]|——)\s*$/,''):full;
 const subtitle=at>0?esc(full.slice(at)).replace(/“[^”]{1,9}”|新反动主义|加速主义/g,'<span>$&</span>'):'';
 const deck=subtitle?`<p class="issue-deck">${subtitle}</p>`:'';
 const hint=!en&&phraseEnd[e.id];
 const cut=hint&&main.includes(hint)?main.indexOf(hint)+hint.length:0;
 const split=cut>0&&cut<main.length;
 const parts=split?[main.slice(0,cut),main.slice(cut)]:[main];
 const width=Math.max(...parts.map(s=>[...s].reduce((n,c)=>n+(/[^\x00-\x7F]/.test(c)?1:/[A-Z]/.test(c) ? .81 : .55),0)));
 const fit=!en&&split?` style="--chunk:${width.toFixed(2)}"`:'';
 const compact=en&&main.length>=60?'long-head':main.length>(en?42:19)?'compact-head':'';
 const content=split?parts.map(part=>`<span>${esc(part)}</span>`).join(''):esc(main);
 return `<h1 class="${compact}"${fit} tabindex="-1">${content}</h1>${deck}`;
}

function subheading(label){
 return `<h2>${esc(label.replace(/[：:]$/,''))}</h2>`;
}
function paragraphs(lines,initial=true){
 return prose(lines.map(line=>line[en]),initial);
}
function prose(text,initial=true){
 const first=text[0]||'';
 const drop=initial&&!en&&first.length>=55&&/^[一-鿿]/.test(first);
 return text.map((line,i)=>`<p${drop&&i===0?' class="drop"':''}>${esc(line)}</p>`).join('');
}
function topicList(lines){
 return `<ul class="topic-list">${lines.map(line=>`<li>${esc(line[en])}</li>`).join('')}</ul>`;
}
function readMore(text){
 return `<details class="full-copy"><summary><span>${t('展开完整介绍','Read full introduction')}</span><span>${t('收起完整介绍','Collapse introduction')}</span></summary>${prose(text,false)}</details>`;
}
// Use only introduction text for the length check. Keep prompts and resources visible.
function introduction(lines,firstParagraph=false){
 const marker=lines.findIndex(([zh])=>zh==='查看更多介绍');
 const text=lines.map(line=>line[en]);
 if(marker>0&&marker<text.length-1)return prose(text.slice(0,marker))+readMore(text.slice(marker+1));
 if(lines.reduce((sum,[zh])=>sum+zh.length,0)<120)return prose(text);

 // Keep the speaker's disclaimer visible in both languages, even before expanding.
 const note=text.at(-1).match(/（纯个人经验分享，不构成医疗建议）$|This is personal experience, not medical advice\.$/)?.[0];
 if(note)text[text.length-1]=text.at(-1).slice(0,-note.length).trimEnd();
 let [lead,...rest]=text;
 // A single large paragraph needs a complete opening sentence, never a clipped line.
 if(!rest.length||(!firstParagraph&&lead.length>(en?220:90))){
  const sentenceEnd=en?/[.?!](?=\s+\S)/g:/[。！？](?![”」』])/g;
  const ends=Array.from(lead.matchAll(sentenceEnd),m=>m.index+1).filter(i=>i<lead.length);
  const cut=ends.find(i=>i>=(en?75:36))||ends[0];
  if(cut){
   rest.unshift(lead.slice(cut).trimStart());
   lead=lead.slice(0,cut);
  }
 }
 if(!rest.length)return paragraphs(lines);
 return prose([lead],false)+readMore(rest)+(note?`<p class="intro-note">${esc(note)}</p>`:'');
}
function subjectBlock(body,heading=t('话题简介','About the topic')){
 return body?`<section class="story-body">${subheading(heading)}${body}</section>`:'';
}
function resourceBlock(e){
 if(!e.refs?.length)return '';
 const links=e.refs.map(({row,href})=>{
  let label=e.copy[row][en].replace(/^→\s*/,'').replace(/https:\/\/\S+/,'').trim().replace(/[：:]$/,'');
  if(e.id==='017')label=e.copy[1][en];
  if(e.id==='033')label=e.copy[2][en].replace(/\u200b/g,'')+' · '+label;
  return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label||href)} <span aria-hidden="true">↗</span></a>`;
 }).join('');
 const description=e.id==='017'?`<p>${esc(e.copy[2][en])}</p>`:'';
 return `<section class="materials"><h3>${t('相关资料','Resources')}</h3><div>${links}</div>${description}</section>`;
}
function filmDiscussion(lines){
 // The source film notes put the synopsis last, after four numbered themes.
 const start=[1,4,6,9];
 const groups=start.map((index,i)=>`<section class="discussion-group"><h3>${esc(lines[index][en])}</h3>${topicList(lines.slice(index+1,start[i+1]??12))}</section>`);
 return {lead:subjectBlock(introduction(lines.slice(12)),t('电影简介','Film synopsis')),
  rest:`<section class="story-body extra-topics">${subheading(lines[0][en])}<div class="film-grid">${groups.join('')}</div></section>`};
}
function issueContent(e){
 const copy=e.copy||[];
 if(!copy.length)return {lead:'',rest:''};
 const outline=discussionOutline(copy);
 if(outline)return outline;
 if(e.id==='F002'&&copy.length===13)return filmDiscussion(copy);
 const omitted=new Set((e.refs||[]).map(ref=>ref.row));
 if(e.id==='017'){omitted.add(1);omitted.add(2)}
 if(e.id==='033')omitted.add(2);
 const lines=copy.filter((_,index)=>!omitted.has(index));
 const label=lines.findIndex(([zh])=>/^(讨论内容|讨论问题|讨论话题|科普会从以下几点展开|然后带大家一起讨论)[：:]?$/.test(zh));
 let lead='',rest='';
 if(e.id==='041'&&lines[0][0]==='活动介绍（请展开）'){
  lead=subjectBlock(paragraphs(lines.slice(1,3))+readMore(lines.slice(3).map(line=>line[en])),t('活动介绍','Event introduction'));
 }else if(e.id==='049'&&lines[1]?.[0]==='准备工作'){
  lead=subjectBlock(paragraphs(lines.slice(0,1)))+
   subjectBlock(paragraphs(lines.slice(2,4),false)+topicList(lines.slice(4,7))+paragraphs(lines.slice(7),false),lines[1][en]);
 }else if(e.id==='025'&&lines.length===3){
  lead=subjectBlock(paragraphs(lines.slice(0,1)))+
   `<p class="file-caption">${esc(lines[1][en])} · ${esc(lines[2][en])}</p>`;
 }else if(label>=0&&label<lines.length-1){
  const intro=lines.slice(0,label);
  lead=subjectBlock(introduction(intro));
  const prompts=lines.slice(label+1);
  const wide=prompts.length>=6;
  const split=Math.round(prompts.length*.6)
  const topics=subjectBlock(wide?`<div class="topic-columns">${topicList(prompts.slice(0,split))}${topicList(prompts.slice(split))}</div>`:topicList(prompts),lines[label][en]);
  if(wide)rest=`<div class="extra-topics">${topics}</div>`;
  else lead+=topics;
 }else if(e.id==='014'){
  lead=subjectBlock(paragraphs(lines.slice(0,1))+topicList(lines.slice(1)));
 }else{
  lead=subjectBlock(e.future?paragraphs(lines):introduction(lines,e.id==='063'));
 }
 return {lead:lead+resourceBlock(e),rest};
}
function issueNeighbors(e,collection){
 const index=collection.indexOf(e);
 const slots=e.future?[collection[index-1],collection[index+1]]:[collection[index+1],collection[index-1]];
 if(!slots.some(Boolean))return '';
 return `<div class="related-issues" role="navigation" aria-label="${t('相邻活动','Adjacent events')}">${slots.map((other,i)=>other?
  `<a href="${issueHref(other)}"><span>${i?t('下一期','Next'):t('上一期','Previous')}　·　${other.id}</span><strong>${title(other)}</strong></a>`:'<span></span>').join('')}</div>`;
}

function arrow(out=false){
 return `<svg class="ico arrow" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${out?'M5 19 19 5M6 5h13v13':'M3 12h17m-6-6 6 6-6 6'}"/></svg>`
}
const support=(foot=false)=>`<button class="support" data-do="support">${cut('heart')}${foot?t('捐款支持','Donate'):t('支持我们','Donate')}</button>`;
const languageLinks=[...document.querySelectorAll('.language-switch a:not([aria-current])')].map(a=>{
 const label=a.getAttribute('aria-label');
 const suffix=a.lang==='en'?'':'<span>中文</span>';
 return `<a lang="${a.lang}" hreflang="${a.hreflang}" href="${esc(a.getAttribute('href'))}" aria-label="${label}" title="${label}">${a.textContent}${suffix}</a>`;
}).join('');
function mast(){
 const labels=routeLabels()
 return `<header class="masthead">
   <div class="nameplate">
    <a class="society" href="${link('top')}" aria-label="${t('启发说首页','Qifa Talk home')}"><img width="64" height="64" data-img="qifa-talk-logo.png" alt="${t('启发说标志','Qifa Talk logo')}"><span lang="en">QIFA TALK</span></a>
    <a class="mastname" href="${link('top')}" aria-label="${t('启发说','Qifa Talk')}"><span lang="${en?'zh-CN':lang}">启发说<i class="stamp" aria-hidden="true">西雅图</i></span></a>
    <div class="community-name">${t('有质量的对话，<span>能让人看见更广阔的世界</span>','Meaningful conversations <span>help us see a wider world.</span>')}</div>
   </div>
   <div class="pressline">
    <div class="tools">${languageLinks}${support()}</div>
    <nav aria-label="${t('主导航','Main navigation')}">${Object.keys(routes).map(k=>`<a href="${link(k)}" ${section===k?'aria-current="page"':''}><span>${labels[k]}</span></a>`).join('')}</nav>
   </div>
 </header>`
}
function imprint(){
 const left=pageKey==='about'?aboutPurpose():communityIntro()
 return `<footer>
  <div class="community-footer">${left}${communityEnd()}</div>
  <div class="imprint-line">
   <a class="contact-email" href="mailto:qifaboard@qifatalk.org">
    <span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>${t('联系我们','Contact us')}</span>
    <span>qifaboard@qifatalk.org</span>
   </a>
   <div class="credits"><b>QIFA TALK</b><span>501(c)(3) ${t('非营利组织','nonprofit')}</span><span>EIN 41-3373140</span><span>WA UBI 606 023 490</span></div>
  </div>
 </footer>`
}

function noEvents(){
 return `<section class="diary no-dates">
  <div class="schedule-list"><h1>${t('未来活动','Coming up')}</h1>
   <p>${t('下一场活动正在筹备中。欢迎加入微信群，留意最新消息。','Our next event is in the works. Join our WeChat group for updates.')}</p>
  </div>
  <aside class="datebooks">${joinControls()}</aside>
 </section>`
}

// The front-page story already covers the first date in the schedule.
function futureIndex(featured){
 const later=scheduleEvents.filter(e=>e.id!==featured.id).slice(0,4)
 const entries=later.map(e=>`<li><a href="${issueHref(e)}">
   ${e.date?`<time datetime="${e.date}">${e.date.slice(5).replace('-','.')} · ${weekday(e.date)}</time>`:`<small>${tentativeMonth(e)}</small>`}
   <b>${title(e)}</b>${arrow()}
  </a></li>`).join('')
 return `<section class="read future-index">
  <div class="section-title"><h2>${t('未来活动','Coming up')}</h2>
   <a href="${link('upcoming')}">${t('查看活动日历','View calendar')} ${arrow()}</a>
  </div>
  ${entries?`<ol>${entries}</ol>`:`<p>${t('后续场次待公布。每周一晚 9 点左右，可在微信群查看最新安排。','More dates to come. We usually post updates in WeChat on Mondays around 9 pm.')}</p>`}
 </section>`
}

function alertText(e){
 if(!e.note)return ''
 if(!e.date)return esc(e.note[en])
 const day=new Date(e.date+'T12:00:00').toLocaleDateString(dateLocale,{year:'numeric',month:'short',day:'numeric'})
 return t('以文字为准','Use the listing')+' · '+day+' · '+venue(e)
}

function posterCaption(e){
 const generic=t('第 '+e.id+' 期 · 活动海报','No. '+e.id+' · Event poster')
 return `<figcaption><span class="${e.note?'schedule-caption':''}">${alertText(e)||generic}</span>${act('zoom:'+e.id,cut('expand')+t('放大','Enlarge'))}</figcaption>`
}

function home(e){
 if(!e)return scheduleEvents.length?upcoming():noEvents()
 const [y,m,d]=e.date.split('-');
 const label=listingStatus(e)
 const cover=e.image?`<figure class="art">${poster(e)}
  ${posterCaption(e)}</figure>`:`<aside class="art">${art(e)}</aside>`
 return `<article class="feature"><div class="front-copy">
  <div class="feature-heading">
    <p class="front-meta"><strong>${t('下期预告','Up next')}</strong><span>${t('第 '+e.id+' 期','No. '+e.id)}</span> · ${listingKind(e)}</p>
    <h1>${!en&&e.id==='071'?title(e).replace('：','：<br>'):heading(e)}</h1>
  </div>
  <div class="facts">
   <div class="day"><time datetime="${e.date}"><small>${t(y+' 年 '+Number(m)+' 月',monthName(e.date.slice(0,7)))}</small><b>${d}</b></time><span>${weekday(e.date)}</span></div>
   <div class="where">${label?`<span class="status">${label}</span>`:''}
    ${e.hour?`<span>${esc(e.hour)}</span>`:''}<span class="venue">${venue(e)}</span>
    ${e.host?`<span class="host">${t('主持人　','Host · ')}${esc(e.host)}</span>`:''}</div>
  </div>
  <div class="actions">${wechatLink()}<a class="to-event" href="${issueHref(e)}">${t('活动详情','Details')} ${arrow()}</a></div>
  ${futureIndex(e)}
 </div>${cover}
 </article>`
}

function communityIntro(){
 return `<section class="introduction">
  <h2>${t('什么是启发说？','What is Qifa Talk?')}</h2>
  <p>${t('启发说是西雅图的华语非营利社群。我们在图书馆聊过《红楼梦》里的诗，也辩过 AI 画的画算不算艺术。在这里，每个人都可以说出自己的看法，也听听不同的声音。','Qifa Talk is a Seattle nonprofit hosting conversations in Chinese. We’ve explored poetry in Dream of the Red Chamber and debated whether AI can make art. Everyone has room to speak and be heard.')}</p>
  ${pageKey==='past'
    ?`<a href="${link('about')}" class="archive-link">${t('关于我们','About us')} <i>→</i></a>`
    :`<a href="${link('past')}" class="archive-link">${t('翻阅 '+archive.length+' 场往期活动','Browse '+archive.length+' past events')} <i>→</i></a>`}
 </section>`;
}
function communityEnd(top){
 return `<section class="support-line">
  <h2>${t('让下一场对话继续','Keep the conversation going')}</h2>
  <p>${t('启发说是 501(c)(3) 公益组织。捐款帮助我们在西雅图持续举办中文讨论和辩论。','Qifa Talk is a 501(c)(3) nonprofit. Donations help us host discussions and debates in Chinese in Seattle.')}</p>
  <div class="giving">
   <a class="textlink" target="_blank" rel="noopener" href="${zeffy}">${t('通过 Zeffy 捐款','Donate via Zeffy')} ↗</a>
   <button data-do="support" aria-label="${t('放大捐款二维码','Enlarge donation QR code')}"><img data-img="zeffy-donation.png" alt="Zeffy"></button>
  </div>
 </section>`;
}

function aboutCopy(){
 const showLink=`<a href="https://zh.wikipedia.org/wiki/%E5%A5%87%E8%91%A9%E8%AF%B4" target="_blank" rel="noopener noreferrer">${t('奇葩说','<i>Qi Pa Shuo</i>')}</a>`
 return `<h1 class="story-heading">${t('关于我们','About us')}</h1>
  <p class="drop">${t(
   '启发说是一个由西雅图华人社区自发发起的非营利交流组织，在美国华盛顿州登记注册成立，并获得了美国国税局（IRS）认定的501(c)(3)非营利公益组织联邦免税资格。我们致力于为华语社区营造一个开放、理性、平等的公共交流空间，让不同背景、不同经历的人能够围绕共同关心的问题，展开认真而深入的对话。',
   'Qifa Talk is a nonprofit founded by members of Seattle’s Chinese community. We are registered in Washington State and recognized by the IRS as a tax-exempt organization under Section 501(c)(3). We want Chinese speakers from different backgrounds and walks of life to have a place to meet as equals and talk openly, thoughtfully and in depth about issues that matter to them.'
  )}</p>
  <p>${t(
   '我们定期举办线上及线下交流活动，讨论内容涵盖哲学、社会、科学、文化、历史、科技等多元议题。我们鼓励参与者自由表达观点、认真倾听彼此，并在事实、逻辑与相互尊重的基础上展开讨论。我们不追求唯一的“标准答案”，而更重视提问、交流、反思与理解的过程；既珍视共识，也重视有建设性的分歧，因为不同观点之间的碰撞，往往能够带来新的理解与启发。',
   'We meet regularly online and in person to discuss philosophy, society, science, culture, history, technology and more. We encourage everyone to speak freely, listen closely and ground the discussion in facts, logic and mutual respect. Asking questions, exchanging ideas, reflecting and coming to understand one another matter more to us than finding a single right answer. We value both common ground and constructive disagreement. When different views meet, we often see something we missed before.'
  )}</p>
  <p>${t(
   `启发说的灵感之一来自爱奇艺辩论节目《${showLink}》。它以轻松、有趣的方式讨论当代议题，也让更多人感受到思辨本身的魅力。我们希望把这种“让思辨变得有趣、让观点真正发生碰撞”的精神带到西雅图华人社区，连接更多具有好奇心、独立思考精神和公共意识的人，共同建设一个持续学习、自由讨论、彼此启发的社区。`,
   `One of our inspirations is ${showLink}, a debate show on iQIYI. Its playful take on contemporary issues showed a wide audience how much fun it can be to think critically. We want to bring that spirit of lively debate to Seattle’s Chinese community. We hope to bring together curious, independent thinkers who care about public life and build a community where we keep learning, speak freely and inspire one another.`
  )}</p>`
}

function about(){
 return aboutStory()+joinGuide()
}
function wechatLink(){
 return `<a class="textlink sign-link" href="${link('about/wechat')}">${t('微信入群报名','Join via WeChat')}</a>`
}
function joinControls(){
 return `<div class="attend">${wechatLink()}</div>`
}

function joinGuide(){
 const qr='qifa-talk-wechat-qr.png'
 return `<section class="join-sheet visit-guide" aria-labelledby="join-title">
  <div class="join-steps">
   <h2 id="join-title" tabindex="-1">${t('如何加入','How to join')}</h2>
   <dl>
    <div><dt>${t('第一次来，怎么进群？','How do I join the group?')}</dt>
     <dd>${t('用微信扫描二维码，添加「启发说小助手」为好友。通过后，小助手会邀请你进群，无需另外发消息。','Scan the QR code in WeChat and add the Qifa Talk assistant. Once your request is accepted, the assistant will invite you into the group. No extra message is needed.')}</dd></div>
    <div><dt>${t('已经在群里，怎么报名？','Already in the group?')}</dt>
     <dd>${t('在群内搜索活动名称，找到当期通知，按说明接龙。出发前请核对时间、地点和名额。','Search for the event title in WeChat and follow the sign-up thread. Check the time, venue and availability before heading out.')}</dd></div>
    <div><dt>${t('活动多久办一次？','How often do we meet?')}</dt>
     <dd>${t('我们通常每一到两周聚一次，多在周末。活动一般免费，周一晚 9 点左右在微信群里发布当期安排。','We usually meet every week or two on weekends. Most events are free. Look for announcements in WeChat on Mondays around 9 pm.')}</dd></div>
   </dl>
   <a class="archive-link" href="${link('upcoming')}">${t('查看近期活动','View upcoming events')} →</a>
  </div>
  <figure id="wechat" tabindex="-1">
   <img width="190" height="190" data-img="${qr}" alt="${t('启发说小助手微信二维码','Assistant WeChat QR code')}">
   <figcaption>${t('启发说小助手','Qifa Talk assistant')}</figcaption>
   <a class="textlink sign-link" href="${asset(qr)}" download="Qifa-WeChat.png">${t('保存二维码','Save QR code')}</a>
   <p>${t('在手机上，先保存二维码，再打开微信「扫一扫」，从相册中选择图片。','On a phone, save the code, then open Scan in WeChat and select the image from your album.')}</p>
  </figure>
 </section>`
}

// Support bookmarked #join links in all languages.
function aboutSection(){
 if(pageKey!=='about')return '';
 if(location.hash==='#wechat')return 'about/wechat';
 if(location.hash==='#join'||location.pathname.endsWith('/join/'))return 'about/join';
 return '';
}
function scrollToSection(){
 const part=aboutSection()
 app.querySelectorAll('.tools a[hreflang]').forEach(language=>{
  const targetUrl=new URL(language.href)
  targetUrl.search=location.search
  targetUrl.hash=location.hash
  language.href=targetUrl.href
 })
 if(!part)return
 const target=$(part==='about/wechat'?'#wechat':'#join-title')
 target.focus({preventScroll:true})
 target.scrollIntoView({block:'start'})
}

function issuePage(e){
 const {lead,rest}=issueContent(e)
 const future=e.future
 const label=listingKind(e)
 const warning=e.image?'':alertText(e)
 const figure=e.image?`<figure class="issue-art">${poster(e)}${posterCaption(e)}
</figure>`:''
 const tools=`<div class="issue-meta">
   <span>${cut('when')}${e.date?eventDate(e):tentativeMonth(e)}${e.hour?' '+esc(e.hour):''}</span>

   <span>${cut('where')}${venue(e)}</span>
   ${e.host?`<span>${cut('host')}${t('主持人 ','Host · ')}${esc(e.host)}</span>`:''}
  </div>`
 const signup=future&&e.date?joinControls():''
 return `<div class="issue-index">
    <div class="lead-label"><b>${t('第 '+e.id+' 期','No. '+e.id)}</b>${label}</div>
    <a href="${link(section)}">← ${routeLabels()[section]}</a>
   </div>
   <article class="issue-article ${future?'future':''}">
    <header class="issue-head">${e.name[0]==='Life Coach 大揭秘'&&!en?'<h1><em lang="en">Life Coach</em> 大揭秘</h1>':headlines(e)}${tools}
    ${warning?`<p class="detail-note">${warning}</p>`:''}
    ${signup}</header>
    ${figure}
    ${lead?`<div class="issue-main"><div class="issue-lead">${lead}</div></div>`:''}
    ${rest?`<div class="continuation">${rest}</div>`:''}
   </article>
   ${issueNeighbors(e,future?scheduleEvents:archive)}
   ${future?'':`<div class="next-link"><a class="archive-link" href="${link('upcoming')}">${t('查看近期活动','View upcoming events')} →</a></div>`}`
}
function mount(){
 const front=pageKey==='top'
 const e=issue||current
 const length=e?[...e.name[en]].reduce((n,c)=>n+(/[a-zA-Z\d ]/.test(c)?.57:1),0):0
 const bucket=length<7?'short':length<=14?'medium':length<=23?'long':'extended'
 const views={top:()=>home(current),upcoming,past:shelf,about}
 document.title=(issue?issue.name[en]:routeLabels()[section])+' · '+t('启发说','Qifa Talk')
 const markup=issue?issuePage(issue):views[pageKey]()
 if(pane.open)pane.close()
 app.innerHTML=`<div class="sheet voice ${front?bucket+(e?.image?' has-image':' no-image'):'inner'}" ${front&&e?`data-number="${e.id}"`:''}>
  ${mast()}<main data-page="${issue?'issue':pageKey}">${markup}</main>${imprint()}</div>`
 if(pageKey==='past')drawShelf()
 if($('#agenda-covers'))drawSchedule()
 hydrate(app)
 // The original server-rendered page remains usable if data or styles fail to load.
 document.getElementById('classic-style')?.remove()
 document.body.id='top'
 document.body.className=''
 Object.assign(document.body.dataset,{edition:'voice',toner:'classic'})
 document.body.replaceChildren(app,pane)
 document.documentElement.classList.remove('loading-paper')
 scrollToSection()
}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a[href^="#"]')
 if(a&&a.hash===location.hash)scrollToSection()
 const button=ev.target.closest('button[data-do]')
 if(!button)return
 const [id,key]=button.dataset.do.split(':')
 if($('.event-shelf')&&calendarAction(id,key))return
 if(id==='toggle-filters')return button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'))
 if(id==='more')return moreIssues(button,ev.detail===0)
 if(id==='toggle-agenda')return toggleAgenda(button,ev.detail===0)
 if(frontAction(id,key))return
 if(id==='close')pane.close();
 else if(id==='zoom'){
  const e=byId[key];
  showPane(title(e),`<img class="large" data-img="${e.image}" alt="${title(e)}">${e.future&&e.note?`<small>${alertText(e)}</small>`:''}`,'zoom');
 }
});
app.addEventListener('input',ev=>{
 if(ev.target.id==='search'){archiveDates.period='';archiveDates.month='';query=ev.target.value;limit=query.trim()?12:archivePage;drawShelf()}
});
pane.addEventListener('click',ev=>{
 const b=pane.getBoundingClientRect();
 if(ev.target===pane&&(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom))pane.close();
});

window.addEventListener('hashchange',scrollToSection)
mount()
})();
