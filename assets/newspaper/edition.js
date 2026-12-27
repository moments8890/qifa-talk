// Enhance the server-rendered bilingual pages. Keep existing paths for bookmarks and sharing.
(() => {
'use strict';
if(!window.qifaEdition)return;
const {events:records, donation:zeffy}=window.qifaEdition;
const {page:pageKey,base}=document.getElementById('edition').dataset;
const en=document.documentElement.lang==='en'?1:0;
const local=path=>base+(en?'/en':'')+path;
const routes={top:'/',upcoming:'/upcoming/',past:'/past/',about:'/about/'};
const app=document.createElement('main');
app.id='app';
const pane=document.createElement('dialog');
pane.setAttribute('aria-labelledby','heading');
const $=s=>app.querySelector(s);
const byId=Object.fromEntries(records.map(e=>[e.id,e]));
const issue=pageKey.startsWith('issue-')?byId[pageKey.slice(6)]:null;
if(!issue&&!routes[pageKey])return;
const section=issue?(issue.future?'upcoming':'past'):pageKey;
const scheduleEvents=records.filter(e=>e.future).reverse();
const current=scheduleEvents[0];
const archive=records.filter(e=>!e.future);
const archivePage=4;
let theme='all',query='',limit=archivePage,sort='pick';
const t=(zh,eng)=>en?eng:zh;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const issueHref=e=>esc(local(e.route));
const act=(id,label,cls='')=>`<button class="${cls}" data-do="${id}">${label}</button>`;
const logo=()=>`<span class="logo">启发说</span>`;
const lang=()=>act('language',t('EN','中文'),'language');
const kinds={all:['全部','All'],debate:['辩论','Debate'],talk:['分享与讨论','Talks'],walk:['体验','Outings'],film:['电影','Films']};
const tag=e=>kinds[e.group][en];
const weekday=date=>new Date(date+'T12:00:00').toLocaleDateString(t('zh-CN','en-US'),{weekday:'short'});
const pretty=e=>new Date(e.date+'T12:00:00').toLocaleDateString(t('zh-CN','en-US'),{month:'long',day:'numeric',year:'numeric'});
const title=e=>esc(e.name[en]);
const venue=e=>esc(e.place[en]);
const alertText=()=>t('海报和活动页的日期、期号不一致，请以微信群通知为准。','The poster and event listing differ. Confirm the date and issue in WeChat.');
const art=e=>e.image?`<img data-img="${e.image}" alt="${title(e)}" decoding="async">`:`<div class="typecover"><small>QIFA TALK　/　${e.id}</small><strong>${title(e)}</strong><span>${tag(e)}</span></div>`;
const poster=e=>!e.image?art(e):`<button class="poster" data-do="zoom:${e.id}" aria-label="${t('放大海报','View poster')}">${art(e)}</button>`;
const monthName=key=>new Date(key+'-01T12:00:00').toLocaleDateString(t('zh-CN','en-US'),{month:'long',year:'numeric'});
const pen=`<svg viewBox="0 0 234 120" preserveAspectRatio="none" aria-hidden="true" class="inkloop">
 <path d="M186 10C139 3 9 3 6 61C3 109 59 114 153 110C214 108 231 93 229 51C226 8 187 2 79 10" stroke-width="3.6"/>
 <path d="M120 6C42 5 2 22 8 73C15 118 93 118 180 105C225 100 236 78 226 37C217 4 149 2 89 10" stroke-width="1.4"/>
 </svg>`;
const icons={
 when:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18M7 15h3m2 0h3M7 18h3"/>',
 where:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 heart:'<path d="M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z"/>',
 expand:'<path d="M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7"/>'
};
const cut=name=>`<svg class="cut" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[name]}</svg>`;
const emblemFile='qifa-talk-logo.png';
function emblem(){
 return `<img class="qifa-emblem" width="364" height="364" data-img="${emblemFile}" alt="${t('启发说标志','Qifa Talk logo')}">`;
}
function coverPoster(e){
 return `<figure class="original">
  ${poster(e)}
  <figcaption>
    <span>${e.id==='073'?t('海报期号、日期有出入，请以群通知为准。','Confirm the issue and date in WeChat.'):t('本期活动海报','Event poster')}</span>
    ${act('zoom:'+e.id,cut('expand')+t('放大','Enlarge'))}
  </figcaption>
 </figure>`;
}
function plateHead(e){
 return `<header class="platehead">
   <div class="region"><a href="${local(routes.top)}" class="brand-home" aria-label="${t('启发说首页','Qifa Talk home')}">${emblem()}</a><div><b>${t('西雅图华语非营利社群','Seattle nonprofit')}</b></div></div>
   <div class="logotype"><div>${logo()}<i aria-hidden="true">西雅图</i></div><small>QIFA TALK</small></div>
   <div class="issue"><b>${t('第','No.')} <em>${e.id}</em> ${t('期','')}</b><small>${monthName(e.date.slice(0,7))}</small></div>
  </header>`;
}
const shelfKey='qifa-shelf';
if(pageKey==='past'){
 try{
  const saved=JSON.parse(sessionStorage.getItem(shelfKey));
  if(saved&&saved.time>Date.now()-1800000){
   if(Object.hasOwn(kinds,saved.theme))theme=saved.theme;
   if(saved.sort==='newest')sort=saved.sort;
   if(typeof saved.query==='string')query=saved.query;
   if(Number.isInteger(saved.limit)&&saved.limit>=archivePage)limit=saved.limit;
  }
 }catch{}
}
const curated=['058','051','056','040','054','057','046','036','032','049','021','068'];
function shelfContent(header){
 const tools=`<div class="sort"><button data-do="pick">${t('编辑选读','Picks')}</button><button data-do="newest">${t('最近举办','Latest')}</button></div>
     <label><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M12 12l6 6"/></svg>
       <input type="search" id="search" placeholder="${t('搜话题、地点、期号','Topic, venue or issue')}" aria-label="${t('搜索往期活动','Search the archive')}" value="${esc(query)}">
     </label>`;
 const label=t('往期活动书架','Event archive');
 return `<section id="archive">
   ${header?header(label,tools):`<div class="shelfhead"><h2>${label}</h2><span class="hair"></span>${tools}</div>`}
   <div class="shelfbody">
      <div class="filters">${Object.keys(kinds).map(k=>`<button data-do="filter:${k}" aria-pressed="${k===theme}">${kinds[k][en]}<b>${archive.filter(e=>k==='all'||e.group===k).length}</b></button>`).join('')}
       <p class="endnote">“${t('带着问题来，带着新的问题回去。','Come with a question. Leave with a new one.')}”</p>
      </div>
      <div id="covers"></div>
   </div>
  </section>`;
}
function drawShelf(){
 const list=$('#covers');
 if(pageKey==='past'){
  try{sessionStorage.setItem(shelfKey,JSON.stringify({time:Date.now(),theme,query,sort,limit}))}catch{}
 }
 const sorted=sort==='pick'?[...curated.map(id=>byId[id]),...records.filter(e=>!curated.includes(e.id))]:records;
 const search=query.trim().toLowerCase();
 const visible=sorted.filter(e=>e&&!e.future&&(theme==='all'||e.group===theme)&&[e.id,...e.name,...e.place].join(' ').toLowerCase().includes(search));
 const exact=visible.findIndex(e=>e.id.toLowerCase()===search);
 if(exact>0)visible.unshift(...visible.splice(exact,1));
 list.innerHTML=`<div class="covergrid">${visible.slice(0,limit).map(e=>`<a class="volume" href="${issueHref(e)}" title="${title(e)}" aria-label="${e.id} · ${title(e)}">
   <div class="plate">${art(e)}</div>
   <small>${e.id}　/　${tag(e)}</small><strong>${title(e)}</strong></a>`).join('')}</div>
   <div class="tail" aria-live="polite">${visible.length?`${Math.min(visible.length,limit)} / ${visible.length}`:t('没有匹配的活动。','No matching events.')}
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

function hydrate(root){
 root.querySelectorAll('img[data-img]').forEach(img=>{
  if(img.closest('[inert]')){img.loading='lazy'}
  img.src=base+'/assets/images/'+img.dataset.img;
 });
}
function leadLabel(e){
 return `<div class="ruling"><strong><i aria-hidden="true">✳</i>${t('下期预告','Up next')}</strong><b>${title(e)}</b></div>`;
}

function noEvents(){
 return `<section class="schedule">${folioHead(t('近期活动','Upcoming events'))}
  <div class="visit-guide"><p>${t('下一场活动正在筹备中。欢迎加入微信群，留意最新消息。','We are planning our next event. Join us on WeChat for updates.')}</p>
  ${act('join',t('加入微信群','Join via WeChat'),'cta')}</div></section>`;
}
function leadStory(e){
 if(!e)return noEvents();
 const headline=e.id==='073'?t('人生教练，<br>该给你<span>答案'+pen+'</span>吗？','Should a life coach<br>give you <span>answers'+pen+'</span>?'):title(e);
 // Keep all the events in the first scheduled week accessible on the front page.
 const start=new Date(e.date+'T00:00:00Z');
 const end=+start+(7-(start.getUTCDay()+6)%7)*86400000;
 const sameWeek=scheduleEvents.slice(1).filter(other=>Date.parse(other.date)<end);
 const joinText=t('加入微信群','Join via WeChat');
 const memberText=t('群内报名指南','Member sign-up');
 return `<article id="coming" class="headline">
  <div class="headline-copy">
    <div class="lead-index">${leadLabel(e)}<a href="${issueHref(e)}" class="lead-detail">${t('活动详情','Details')} →</a></div>
    <h1>${headline}</h1>
    <p class="hostline">${listingKind(e)}${e.host?'<i></i>'+t('主持人 ','Hosted by ')+esc(e.host):''}</p>
    <div class="wherewhen">
     <div>${cut('when')}<time datetime="${e.date}">${pretty(e)} · ${weekday(e.date)}</time>${listingStatus(e)?'<mark>'+listingStatus(e)+'</mark>':''}</div>
     <div>${cut('where')}${venue(e)}</div>
    </div>
    ${sameWeek.map(other=>`<a class="archive-link" href="${issueHref(other)}">${weekday(other.date)} · ${title(other)} →</a>`).join('')}
    <div class="attend">${act('join',joinText+' <span>→</span>','cta')}${act('member',memberText,'textlink')}</div>
    <p class="registration">${t('活动通常免费，周一晚 9 点左右在群里接龙报名。','Most events are free. Sign up in WeChat, usually Mondays at 9 pm.')}</p>
  </div>
  ${e.image?coverPoster(e):`<figure class="original">${art(e)}</figure>`}
 </article>`;
}
function routeLabels(){
 return {top:t('首页','Home'),upcoming:t('近期活动','Upcoming'),past:t('往期活动','Archive'),about:t('关于我们','About')};
}
function navigation(){
 const labels=routeLabels();
 return `<nav aria-label="${t('主导航','Navigation')}">
  <div class="sections">${Object.keys(routes).map(key=>`<a href="${local(routes[key])}" ${key===section?'aria-current="page"':''}>${labels[key]}</a>`).join('')}</div>
  <div class="rightnav">${lang()}<button data-do="support" aria-label="${t('支持我们','Donate')}">${cut('heart')}<span>${t('支持我们','Donate')}</span></button></div>
 </nav>`;
}

function edition(){
 if(issue)return issuePage(issue);
 const parts={
  top:[leadStory(current),communityIntro()],
  upcoming:[schedulePage(),scheduleNote()],
  past:[shelfContent((label,tools)=>folioHead(label,tools,'shelfhead')),current?nextListing(current):scheduleNote()],
  about:[aboutStory(),aboutPurpose()]
 };
 return `<div class="press coast poster-edition proof journal">
  ${plateHead(current||archive[0])}
  <p class="mobile-mission">${t('西雅图华语非营利社群','A Chinese-speaking nonprofit in Seattle')}</p>
  ${navigation()}
  <div class="sheet-pages">${Object.entries(parts).map(([key,[primary,note]])=>
    `<div class="sheet-page" data-section="${key}" ${section===key?'':'inert'}>
      ${primary}${note}${communityEnd('#top')}
    </div>`).join('')}</div>
 </div>`;
}
function nextListing(e){
 return `<section class="manifest next-listing">
  <h2>${t('下期预告','Up next')} · ${title(e)}</h2>
  <div class="next-venue">${pretty(e)}${e.id==='073'?t('（暂定）',' (tentative)'):''} · ${venue(e)}</div>
  <a class="archive-link" href="${local(routes.upcoming)}">${t('查看近期活动与报名方式','Upcoming events and sign-up')} →</a>
 </section>`;
}
function aboutStory(){
 const values=[
  [t('开放','Openness'),t('无论背景和经历如何，都欢迎你带着自己的看法加入讨论。','Whatever your background, your perspective is welcome here.')],
  [t('尊重','Respect'),t('可以质疑一个观点，也请听对方把理由讲完。','Question an idea and give the person who offered it time to explain.')],
  [t('好奇','Curiosity'),t('遇到陌生的领域，从一句“为什么”开始。','When a subject is new to us, we start by asking why.')],
  [t('连接','Connection'),t('在一次次交谈中，慢慢认识一个观点背后的人。','Over time, we get to know the person behind an opinion.')]
 ];
 return `<article class="about-page">
  ${folioHead(t('关于我们','About us'))}
  <div class="about-story">
   <div class="story-column">
    <blockquote>${t('有质量的对话，<br>能让人看见更广阔的世界。','Meaningful conversations help us see a wider world.')}</blockquote>
    <p>${t('启发说是西雅图华人自发成立的非营利组织。我们在图书馆碰面，在公园边走边聊，也在线上相聚。大家用中文聊哲学、社会、科学与文化。','Qifa Talk is a nonprofit founded by members of Seattle’s Chinese community. We meet in libraries, in parks and online to discuss philosophy, society, science and culture in Chinese.')}</p>
    <p>${t('我们的灵感之一来自辩论节目《奇葩说》。它让我们看到，严肃的问题也可以聊得很有趣。我们想把这样的对话带到西雅图。','One of our inspirations was the debate show <i>Qi Pa Shuo</i>. It showed us how much fun a serious question can be. We wanted to bring that spirit to Seattle.')}</p>
    <p>${t('我们会分成正反两方辩论，也会听成员分享自己感兴趣的话题，或在看完同一部电影后，谈谈各自看到了什么。即使最后仍有分歧，能听懂对方为什么这样想，也是一种收获。','Sometimes we take opposing sides in a debate. Other times a member introduces a subject they love, or we sit down after a film to compare what we saw. Even when we still disagree, it matters that we understand why someone sees things differently.')}</p>
   </div>
   <section class="story-values">
    <h2>${t('我们的价值观','Our values')}</h2>
    <dl>${values.map(([name,detail],i)=>`<div><dt><i aria-hidden="true">0${i+1}</i>${name}</dt><dd>${detail}</dd></div>`).join('')}</dl>
   </section>
  </div>
 </article>`;
}
function aboutPurpose(){
 return `<section class="manifest about-purpose">
  <h2>${t('公益宗旨','Our purpose')}</h2>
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
 if(e.id==='073')return t('科普与讨论','Discussion');
 return e.group==='film'?t('观影与讨论','Film club'):e.group==='walk'?t('户外体验','Outing'):tag(e);
}
function listingStatus(e){
 return e.id==='073'?t('日期待确认','Date TBC'):'';
}
function scheduleRow(e){
 const date=new Date(e.date+'T12:00:00');
 const mon=date.toLocaleDateString(t('zh-CN','en-US'),{month:'short'});
 const status=listingStatus(e);
 return `<li><a class="date-entry" href="${issueHref(e)}">
  <time datetime="${e.date}"><span>${mon}</span><b>${e.date.slice(-2)}</b><span>${weekday(e.date)}</span></time>
  <span class="entry-copy">
   <span class="entry-rubric"><span>${t('第 '+e.id+' 期','No. '+e.id)}　·　${listingKind(e)}</span>${status?`<small>${status}</small>`:''}</span>
   <strong>${title(e)}</strong>
   <span class="entry-meta"><span>${e.hour||t('时间待定','Time TBC')}</span><span>${venue(e)}</span></span>
  </span>
  <span class="entry-go" aria-hidden="true">→</span>
 </a></li>`;
}
function miniCalendar(month,events,active){
 const first=new Date(month+'-01T12:00:00');
 const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const blanks=(first.getDay()+6)%7;
 const weekdays=en?['M','T','W','T','F','S','S']:[...'一二三四五六日'];
 const days=Array.from({length:count},(_,i)=>{
  const date=month+'-'+String(i+1).padStart(2,'0');
  const e=events.find(item=>item.date===date);
  if(!e)return `<span>${i+1}</span>`;
  return `<a href="${issueHref(e)}" aria-label="${pretty(e)} · ${title(e)} · ${listingStatus(e)}" title="${title(e)}">${i+1}${pen}</a>`;
 });
 return `<section class="datebook" data-month="${month}" data-active="${active}"><h2>${monthName(month)}</h2>
 <div class="date-grid">${weekdays.map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(blanks)}${days.join('')}</div></section>`;
}
function singleVisit(e){
 return `<section class="visit-guide">
  <h2>${t('参加前，先看这里','Before you come')}</h2>
  <dl>
   <dt>${t('第一次来，怎么进群？','How do I join the group?')}</dt>
   <dd>${t('用微信添加启发说小助手，等小助手邀请你进群。','Add the Qifa Talk assistant on WeChat and wait for an invitation.')} ${act('join',t('查看二维码','Show QR code')+' ↗','archive-link')}</dd>
   <dt>${t('已经在群里，怎么找这一场？','Already in the group?')}</dt>
   <dd>${t('在群内搜索「'+title(e)+'」，找到当期通知，按说明接龙。','Search the group for “'+esc(e.name[0])+'” and follow the sign-up instructions.')}</dd>
   <dt>${t('出发前还要确认什么？','What should I check?')}</dt>
   <dd>${t('请核对本期群通知里的时间、地点和名额。','Check the latest time, location and availability in the group announcement.')}</dd>
  </dl>
 </section>`;
}
function schedulePage(events=scheduleEvents){
 const months=[...new Set(events.map(e=>e.date.slice(0,7)))];
 if(!events.length)return noEvents();
 const note=t(`共 ${events.length} 场`,`${events.length} event${events.length===1?'':'s'}`);
 return `<section class="schedule">
  ${folioHead(t('近期活动','Upcoming events'),`<span class="folio-note">${note}</span>`)}
  <div class="diary">
   <div class="schedule-list"><ol class="entries">${events.map(scheduleRow).join('')}</ol>
    ${events.length===1?singleVisit(events[0]):''}
   </div>
   <aside class="datebooks" aria-label="${t('活动月历','Event calendar')}">
    ${months.length>1?`<div class="month-picker">${months.map((m,i)=>`<button aria-pressed="${!i}" data-do="calendar:${m}">${monthName(m)}</button>`).join('')}</div>`:''}
    ${months.map((m,i)=>miniCalendar(m,events,!i)).join('')}
   </aside>
  </div>
 </section>`;
}
function scheduleNote(){
 if(scheduleEvents.length===1)return `<section class="manifest"><h2>${t('活动多久办一次？','How often do we meet?')}</h2>
 <p>${t('我们通常每一到两周聚一次，多在周末。活动一般免费，周一晚 9 点左右在微信群里发布当期安排。','We usually meet every week or two on weekends. Most events are free. Look for announcements in WeChat on Mondays around 9 pm.')}</p>
 <a class="archive-link" href="${local(routes.past)}">${t('翻阅往期活动','Browse past events')} →</a></section>`;
 return `<section class="manifest"><h2>${t('怎么报名？','How to sign up')}</h2>
 <p>${t('活动通常免费。每周一晚 9 点左右，我们在微信群发布当期通知，确认时间和地点后就可以接龙报名。','Most events are free. Look for a WeChat announcement around 9 pm on Mondays. Check the date and venue, then add your name to the sign-up thread.')}</p>
 ${act('join',t('加入微信群','Join via WeChat')+' →','archive-link')}</section>`;
}
function communityIntro(){
 return `<section class="manifest">
  <h2>${t('什么是启发说？','What is Qifa Talk?')}</h2>
  <p>${t('启发说是西雅图的华语非营利社群。我们在图书馆聊过《红楼梦》里的诗，也辩过 AI 画的画算不算艺术。在这里，每个人都可以说出自己的看法，也听听不同的声音。','Qifa Talk is a Seattle nonprofit hosting conversations in Chinese. We’ve explored poetry in Dream of the Red Chamber and debated whether AI can make art. Everyone has room to speak and be heard.')}</p>
  <a href="${local(routes.past)}" class="archive-link">${t('翻阅 '+archive.length+' 场往期活动','Browse '+archive.length+' past events')} <i>→</i></a>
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
 </section>
 <footer><span><b>QIFA TALK</b><span>EIN 41-3373140</span><span>WA UBI 606 023 490</span></span>
 <a href="${top}">${t('回到报头','Top')} ↑</a></footer>`;
}
function frontAction(id,key){
 if(id==='calendar'){
  const calendar=app.querySelector('.sheet-page:not([inert]) .datebooks');
  calendar.querySelectorAll('.month-picker button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do==='calendar:'+key)));
  calendar.querySelectorAll('.datebook').forEach(c=>c.dataset.active=String(c.dataset.month===key));
  return true;
 }
 if(id==='join'){
  showPane(t('第一次来，怎么参加？','Joining for the first time'),`
    <ol>
      <li>${t('扫码添加「启发说小助手」为微信好友。','Scan the code to add our assistant on WeChat.')}</li>
      <li>${t('等小助手邀请你加入微信群。','Wait for the assistant to invite you into the group.')}</li>
      <li>${t('在群里查看当期通知，确认时间和地点后接龙报名。','Check the latest date and venue in the group and add your name to the sign-up thread.')}</li>
    </ol>
    <img class="qr" data-img="qifa-talk-wechat-qr.png" alt="${t('小助手的个人微信二维码','Assistant’s personal WeChat QR code')}">
    <a class="textlink" download="Qifa-WeChat.png" href="${base+'/assets/images/qifa-talk-wechat-qr.png'}">${t('保存二维码','Save QR code')} ↓</a>`,'community-modal');
  return true;
 }
 if(id==='support'){
  showPane(t('支持启发说','Support Qifa Talk'),`
   <p>${t('你的捐款支持在西雅图举办的中文讨论与辩论活动。参加活动无需捐款。','Your gift supports Chinese-language conversations and debates in Seattle. You can take part without donating.')}</p>
   <img class="qr" data-img="zeffy-donation.png" alt="${t('Zeffy 捐款二维码','Zeffy donation QR code')}">
   <a class="cta" target="_blank" rel="noopener" href="${zeffy}">${t('通过 Zeffy 捐款','Donate via Zeffy')} ↗</a>
   <p class="registration-info">QIFA TALK · 501(c)(3) · EIN 41-3373140</p>`,'community-modal');
  return true;
 }
 if(!['filter','pick','newest','reset','more'].includes(id))return false;
 if(id==='more')limit+=8;
 else limit=archivePage;
 if(id==='filter')theme=key;
 if(id==='pick'||id==='newest')sort=id;
 if(id==='reset'){theme='all';query='';$('#search').value=''}
 document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do==='filter:'+theme)));
 drawShelf();
 if(id==='more'){
  const next=document.querySelectorAll('.volume')[limit-8];
  if(next)next.focus({preventScroll:true});
 }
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
 '061':'未知探索局 ','064':'基督','065':'大法官：','066':'——','068':'旅行：','070':'黄仁勋：'
};
const deckCues={
 '017':['','A Chinese Online Subculture'],'022':['从基督','The History'],
 '027':['','The Art of'],'030':['','Democracy and'],'032':['','Escaping'],
 '041':['施特劳斯','Strauss,'],'042':['','Waiting for'],'050':['聊聊我们的',''],
 '062':['气候变化','Climate Change'],'066':['从文学','Understanding'],
 '069':['从Chinatown','Chinatown and']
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
  const wide=prompts.length>=6||intro.some(([zh])=>zh==='查看更多介绍')||e.id==='017'||e.id==='032';
  const topics=subjectBlock(topicList(prompts),lines[label][en]);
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
function issuePage(e){
 const future=e.future;
 const content=issueContent(e);
 const displayClass=content.rest?' has-outline':(!future&&!content.lead?' short-record':'');
 const list=future?'upcoming':'past';
 const linkBack=`<a class="folio-note" href="${local(routes[list])}">← ${routeLabels()[list]}</a>`;
 const label=e.kind?(en&&/[一-鿿]/.test(e.kind[en])?listingKind(e):esc(e.kind[en])):listingKind(e);
 const status=e.future&&e.id==='073'?alertText():'';
 const posterCol=e.image?`<figure class="issue-art">${poster(e)}<figcaption><span>${t('第 '+e.id+' 期 · 活动海报','No. '+e.id+' · Event poster')}</span>${act('zoom:'+e.id,cut('expand')+t('放大','Enlarge'))}</figcaption></figure>`:'';
 const data=[pretty(e)+' · '+weekday(e.date)+(e.hour?' '+e.hour:''),venue(e),e.host?t('主持人 ','Host · ')+esc(e.host):''];
 return `<div id="issue-${e.id}" class="press coast poster-edition proof journal reading">
  ${plateHead(e)}<p class="mobile-mission">${t('西雅图华语非营利社群','A Chinese-speaking nonprofit in Seattle')}</p>
  ${navigation()}
  <div class="issue-index">${linkBack}<span>${label}　·　${future?t('近期预告','Upcoming'):t('往期回顾','Archive')}</span></div>
  <article class="issue-article${posterCol?'':' no-art'}${displayClass}">
   <header class="issue-head">
    ${headlines(e)}
    <div class="issue-meta">${data.filter(Boolean).map(line=>`<span>${line}</span>`).join('')}</div>
   </header>
   ${posterCol}
   <div class="issue-main">
    ${status?`<p class="detail-note">${status}</p>`:''}
    ${content.lead?`<div class="issue-lead">${content.lead}</div>`:''}${content.rest}
    ${e.future&&!e.copy?.length?singleVisit(e):''}
    ${e.future?`<div class="attend">${act('join',t('加入微信群','Join via WeChat')+' →','cta')}${act('member',t('群内报名指南','Member sign-up'),'textlink')}</div>`:''}
    ${!future?`<a href="${local(routes.upcoming)}" class="archive-link">${t('查看近期活动','Upcoming events')} →</a>`:''}
   </div>
  </article>
  ${issueNeighbors(e,future?scheduleEvents:archive)}
  ${communityEnd('#top')}
 </div>`;
}

document.addEventListener('click',ev=>{
 const button=ev.target.closest('button[data-do]');
 if(!button)return;
 const [id,key]=button.dataset.do.split(':');
 if(frontAction(id,key))return;
 if(id==='language'){
  location.assign(base+(en?'':'/en')+(issue?issue.route:routes[section]));
 }else if(id==='close')pane.close();
 else if(id==='zoom'){
  const e=byId[key];
  showPane(title(e),`<img class="large" data-img="${e.image}" alt="${title(e)}">${e.future&&e.id==='073'?`<small>${alertText()}</small>`:''}`,'zoom');
 }else if(id==='member'){
  const e=issue||current;
  showPane(t('在微信群报名','Sign up in WeChat'),`<p>${t('在群内搜索「'+title(e)+'」，找到当期通知，按说明接龙。','Search the group for “'+esc(e.name[0])+'” and follow the sign-up instructions.')}</p>${e.id==='073'?'<p>'+alertText()+'</p>':''}`);
 }
});
app.addEventListener('input',ev=>{
 if(ev.target.id==='search'){query=ev.target.value;limit=query.trim()?12:archivePage;drawShelf()}
});
pane.addEventListener('click',ev=>{
 const b=pane.getBoundingClientRect();
 if(ev.target===pane&&(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom))pane.close();
});

// Only replace the fallback once the full edition has rendered successfully.
if(!document.getElementById('paper-style').sheet)return;
app.innerHTML=edition();
hydrate(app);
if($('#covers'))drawShelf();
document.getElementById('classic-style').remove();
document.body.id='top';
document.body.className='';
Object.assign(document.body.dataset,{sheet:'print',version:'3',tone:'pine',view:'press'});
document.body.replaceChildren(app,pane);
document.documentElement.classList.remove('loading-paper');
})();
