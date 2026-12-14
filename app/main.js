'use strict';
const $=s=>document.querySelector(s), {heroes:H,items:I,memo:M,relics:R,lto:L}=DB;
const all={...H,...M,...I},ids=Object.keys,hs=ids(H),ms=ids(M);
const win=window.chrome && window.chrome.webview, send=x=>{if(win)win.postMessage(x)};
const android=!!window.Handbook;
const progress=heroProgress(hs,raw=>{
 try{
   if(win)send('progress:'+raw);
   else if(window.Handbook){if(!window.Handbook.save(raw))toast('记录保存失败');}
   else localStorage.setItem('midway-heroes',raw);
 }catch(_){toast('记录保存失败，本次仍生效')}
});
if(!win)try{progress.load(window.Handbook?window.Handbook.read():localStorage.getItem('midway-heroes'))}catch(_){}
function mark(k){
 const done=progress.done(k);
 return `<button class="mark" data-clear="${k}" aria-pressed="${done}" aria-label="${done?'长按取消通关':'长按标记通关'}"><span>${done?'✓ 已通关':'长按标记通关'}</span></button>`;
}
const paths={
 home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3Z',
 theme:'M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',
 relic:'M3 9l5-6h8l5 6-9 12L3 9h18M8 3l4 18 4-18',
 memo:'M5 9h14v12H5zM3 6h18v4H3zM12 6v15M12 6C1 6 8-3 12 6c4-9 11 0 0 0',
 hero:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 10l4 4 4-4',
 pin:'M8 3h8l-1 7 4 5H5l4-5zM12 15v7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3q-2 1-2 3M12 17v.2',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'
};
const svg=k=>`<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[k]}"/></svg>`;
const tabs={hero:'英雄图鉴',relic:'遗物图鉴',memo:'纪念品图鉴'};
$('#tabs').innerHTML=ids(tabs).map(t=>`<button data-tab="${t}">${svg(t)}${tabs[t]}</button>`).join('');
for(const b of document.querySelectorAll('.actions button')) b.innerHTML=svg(b.dataset.act);
$('#glass').innerHTML=svg('search');
let dark=false;
function theme(on,save){
 dark=on;
 document.body.classList.toggle('light',!dark);
 const b=$('[data-act=theme]');
 b.innerHTML=svg(dark?'sun':'theme');
 b.title=dark?'切换浅色模式':'切换深色模式';b.setAttribute('aria-label',b.title);
 if(save)try{
  if(android)window.Handbook.setDark(dark);
  else localStorage.setItem('midway-theme',dark?'dark':'light');
 }catch(_){}
}
try{theme(android?window.Handbook.isDark():localStorage.getItem('midway-theme')==='dark')}catch(_){theme(false)}
const escape=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const name=k=>escape(all[k].n), img=k=>`<img decoding="async" src="icons/${H[k]?'h_':''}${k}.webp" alt="${name(k)}" draggable="false">`;
const heroList=k=>I[k]?I[k].heroes||[]:[...M[k].main,...M[k].flex];
const type=k=>H[k]?'hero':M[k]?'memo':R.includes(k)?'relic':'item';
const button=(k,inside='',css='')=>`<button data-id="${k}" class="${css}" aria-label="${name(k)}">${img(k)}${inside}</button>`;
const pool=(keys,picks=[])=>`<div class="pool">${keys.map(k=>button(k,name(k),'tile '+(M[k]?'sou':H[k]?'person':'')+(picks.includes(k)?' picked':''))).join('')}</div>`;
const price=n=>n?`<span class="price">${n}</span>`:'';
function parts(k,full=false){
 const v=I[k],r=v.recipes;
 return r.slice(0,full?r.length:1).map((group,j)=>`<div class="parts">${j?'<i>或</i>':''}${group.map(p=>button(p,full?name(p):'')).join('<i>+</i>')}${v.fee?`<i>+</i><button class="fee" data-fee="${v.fee}">${img('item_recipe')}${full?'卷轴 ':''}${v.fee}</button>`:''}${!full&&r.length>1?`<button class="more" data-id="${k}">另 ${r.length-1} 种</button>`:''}</div>`).join('');
}
function head(k,full=false){
 const v=all[k],t=type(k);
 const sub=M[k]?`<span class="tag">${v.cat}</span>${v.only?name(v.only)+'专属':'共享纪念品'}`:
 H[k]?escape(v.en):price(v.cost)+(t==='relic'?`<span class="tag">${v.mid?'中间件':'成品遗物'}</span>`:L.includes(k)?'<span class="tag">限时特惠</span>':'');
 const inner=`${img(k)}<div><strong>${name(k)}</strong><span class="label">${sub}</span></div>`;
 return full?`<div class="rowhead">${inner}</div>`:`<button class="rowhead" data-id="${k}">${inner}<span class="arrow">${svg('forward')}</span></button>`;
}
function card(k){
 if(H[k])return `<section class="profile ${progress.done(k)?'cleared':''}"><button data-open="${k}">${img(k)}<div><strong>${name(k)}</strong>${progress.done(k)?'<span class="clearedBadge">✓ 已通关</span>':''}</div></button></section>`;
 const list=heroList(k),n=innerWidth<360?5:6;
 return `<section class="card ${type(k)}">${head(k)}${M[k]?`<p>${escape(M[k].d)}</p>`:parts(k)}
 <div class="faces"><span class="label">适用英雄</span>${list.slice(0,n).map(h=>button(h)).join('')}${list.length>n?`<button class="more" data-id="${k}">+${list.length-n}</button>`:''}</div></section>`;
}
function hero(k){
 const picks=guides[k].picks;
 const relics=R.filter(x=>I[x].heroes.includes(k)),main=ms.filter(x=>M[x].main.includes(k)),flex=ms.filter(x=>M[x].flex.includes(k));
 const block=(t,keys,after='',promo=false)=>`<section class="block ${promo?'promo':''}"><h2>${t}<small>${keys.length} 件</small></h2>${pool(keys,picks)}${after}</section>`;
 const group=(t,keys)=>keys.length?`<p class="label">${t}　${keys.length}</p>${pool(keys,picks)}`:'';
 const upgrades=H[k].upgrades.map(([a,b])=>`<div class="parts">${button(a,' '+name(a))} → ${button(b,' '+name(b))}</div>`).join('');
 return `<div class="title heroTitle ${progress.done(k)?'cleared':''}">${img(k)}<div><h1>${name(k)}</h1>${mark(k)}</div><button class="cta" data-tab="hero">切换英雄</button></div>
 <div class="legend">推荐选择</div>
 ${block('遗物池',relics.filter(x=>!I[x].mid),group('关联中间件',relics.filter(x=>I[x].mid)))}
 <section class="block"><h2>纪念品池<small>${main.length+flex.length} 件</small></h2>${group('专属',main.filter(x=>M[x].only))}${group('共享主池',main.filter(x=>!M[x].only))}${group('弹性池',flex)}</section>
 ${block('常规装备池',H[k].gear)}
 ${block('限时特惠 · 全英雄共享',L,upgrades?'<h3>本英雄的定向升级</h3>'+upgrades:'',true)}`;
}
const sc=$('#scroll'),q=$('#query'),filter=$('#heroFilter'),kind=$('#kind'),shade=$('#shade'),dialog=$('article');
const initial=(tab,k='')=>({tab,k,q:'',hero:'',cat:'',y:0});
let page=initial('hero'),past=[],future=[],stack=[],overlay=false,hotkey='';
function sync(){
 $('[data-act=back]').disabled=!past.length&&!stack.length;
 $('[data-act=forward]').disabled=!future.length||!!stack.length;
}
let exitUntil=0;
function resetExit(){
 if(exitUntil)$('#toast').hidden=true;
 exitUntil=0;
}
function snapshot(){
 page.y=sc.scrollTop;
 return page;
}
function home(){
 const prior=snapshot();
 past=!android&&(prior.k||prior.tab!=='hero'||prior.q||prior.y)?[prior]:[];
 future=[];page=initial('hero');draw();
}
function navigate(p){
 if(android&&!p.k)past=[];
 else {
   past.push(snapshot());
   if(android&&past.length>2)past.splice(1,past.length-2);
   if(past.length>90)past.shift();
 }
 future=[];page=p;draw();
}
function move(back){
 if(stack.length){if(back)pop();return true}
 const src=back?past:future;
 if(!src.length)return false;
 (back?future:past).push(snapshot());page=src.pop();draw();return true;
}
window.goBack=()=>{
 cancel();
 if(android&&stack.length){closeAll();return true}
 if(move(true))return true;
 if(!android)return false;
 if(Date.now()<exitUntil){resetExit();return false}
 exitUntil=Date.now()+2000;
 toast('再次滑动退出',2000);
 return true;
};
function openPage(k){
 if(type(k)==='item')return show(k);
 navigate(initial(type(k),k));
}
function option(value,label){return `<option value="${value}">${label}</option>`}
filter.innerHTML=option('','全部英雄')+hs.map(h=>option(h,name(h))).join('');
const words={};
for(const k of ids(all)){
 const v=all[k];
 words[k]=[v.n,v.en,H[k]?guides[k].alias+' '+guides[k].picks.map(x=>all[x].n).join(' '):v.d,...(I[k]?[].concat(...v.recipes).map(x=>all[x].n):[]),
 ...(H[k]?[]:heroList(k).map(h=>H[h].n+' '+guides[h].alias))].join(' ').toLowerCase();
}
function draw(){
 const wasScrolled=sc.scrollTop>0;
 resetExit();cancel();hideTip();stopList();closeAll();
 const {tab:t,k}=page;
 $('#order').hidden=t!=='hero'||!!k;
 if(t==='hero'&&k)progress.visit(k);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
 $('#tools').hidden=!!k;
 if(k){
 $('#content').innerHTML=t==='hero'?hero(k):`<div class="title"><h1>${tabs[t]}</h1><button data-tab="${t}" class="cta">查看全部</button></div><div class="block">${detail(k,false)}</div>`;
 }else{
 q.value=page.q;q.placeholder={hero:'搜索英雄、简称或推荐物品',memo:'搜索纪念品、效果或英雄',relic:'搜索遗物、合成材料或英雄'}[t];
 filter.hidden=kind.hidden=t==='hero';filter.value=page.hero;
 const kinds=t==='memo'?['专属','共享',...new Set(ms.map(m=>M[m].cat))]:['成品遗物','中间件'];
 kind.innerHTML=option('','全部类型')+kinds.map(x=>option(x,x)).join('');kind.value=page.cat;
 results(page.rendered);
 }
 if(page.y||wasScrolled)sc.scrollTop=page.y;
 sync();
}
const more=$('#more');
let pending=null,observer=null;
function stopList(){
 if(observer)observer.disconnect();
 observer=null;pending=null;more.hidden=true;
}
function appendCards(n){
 if(!pending)return;
 const {grid,list}=pending;
 const start=page.rendered;
 page.rendered=Math.min(start+n,list.length);
 grid.insertAdjacentHTML('beforeend',list.slice(start,page.rendered).map(card).join(''));
 if(page.rendered===list.length){stopList();return}
 more.hidden=false;
 if(!observer){
   observer=new IntersectionObserver(entries=>{
     if(pending&&pending.grid===grid&&entries.some(e=>e.isIntersecting))appendCards(innerWidth<740?10:24);
   },{root:sc,rootMargin:'0px 0px 900px 0px'});
 }
 observer.unobserve(more);observer.observe(more);
}
function results(restore=0){
 stopList();
 const terms=page.q.trim().toLowerCase().split(/\s+/);
 const {tab:t,cat,hero:h}=page;
 if(t==='hero')$('#order').innerHTML=`<span>${progress.sorted()?'最近查看优先':'默认顺序'}　已通关 <b>${progress.count()} / ${hs.length}</b></span><button class="more" data-act="sortReset" ${progress.sorted()?'':'disabled'}>↺ 恢复默认顺序</button>`;
 const list=(t==='hero'?progress.list():t==='memo'?ms:R).filter(k=>{
 if(h&&!heroList(k).includes(h))return false;
 if(cat&&!(M[k]?M[k].cat===cat||(M[k].only?'专属':'共享')===cat:(I[k].mid?'中间件':'成品遗物')===cat))return false;
 return terms.every(x=>words[k].includes(x));
 });
 $('#count').innerHTML=`共 <b>${list.length}</b> ${t==='hero'?'位':'件'}`;
 const container=$('#content');
 if(!list.length){
   container.innerHTML='<div class="empty">没有匹配项　<button class="cta" data-act="reset">清空筛选</button></div>';
   return;
 }
 container.innerHTML=`<div class="${t==='hero'?'roster':'grid'}"></div>`;
 const grid=container.firstElementChild;
 if(t==='memo'&&window.IntersectionObserver){
   pending={grid,list};page.rendered=0;
   const batch=innerWidth<740?10:24;
   appendCards(Math.max(batch,restore));
 }else{
   grid.innerHTML=list.map(card).join('');
 }
}
q.oninput=filter.onchange=kind.onchange=()=>{resetExit();page.q=q.value;page.hero=filter.value;page.cat=kind.value;results();sc.scrollTop=0};
function detail(k,jump=true){
 const v=all[k];
 let body=head(k,true);
 if(H[k])body+='<h3>推荐选择</h3>'+pool(guides[k].picks);
 else{
 if(v.stats)body+=`<p class="stats">${escape(v.stats)}</p>`;
 if(v.d)body+=`<p class="desc">${escape(v.d)}</p>`;
 if(I[k]){
 body+='<h3>合成配方</h3>'+(v.recipes.length?parts(k,true):'<p class="label">无需合成</p>');
 const next=ids(I).filter(i=>I[i].recipes.some(r=>r.includes(k)));
 if(next.length)body+='<h3>可合成为</h3>'+pool(next);
 }
 if(v.heroes)body+=`<h3>适用英雄 · ${v.heroes.length}</h3>`+pool(v.heroes);
 if(M[k])for(const [t,list] of [['主池英雄',v.main],['弹性池英雄',v.flex]])if(list.length)body+=`<h3>${t} · ${list.length}</h3>`+pool(list);
 }
 if(jump&&type(k)!=='item')body+=`<button class="cta" data-open="${k}">打开${tabs[type(k)]} →</button>`;
 return body;
}
function help(){
 return `<h2>奇境随查 · Midway Pocket</h2><p class="label">Dota 2 迷乱奇境离线手册</p><p class="desc">点击图标查看详情，长按跳到对应图鉴。金色边框标记推荐物品。长按英雄详情页的通关按钮可标记或取消。${android?'左右滑动返回，在任一图鉴首页连续返回两次退出。':'用箭头、鼠标侧键或 Alt + ← / → 回看。'}</p>
 ${win?`<h3>置顶快捷键</h3><button class="cta" id="key" data-act="key">${escape(hotkey)}　·　点击修改</button><p class="desc">按组合键呼出或收起。置顶时右键尝试穿透。锁定后，全部鼠标操作交给下方窗口，只能用快捷键解除。推荐无边框窗口模式。</p>`:''}
 <h3>本地资料 · ${DB.version}</h3><p class="label">${DB.date}　31 位英雄、31 件遗物（含 6 件中间件）、184 件纪念品。适用英雄按资料中的池归类，打法为建议。<br>参考 midwaymadness.org、奇境构筑所、MCDAW/miluan-chart。Dota 2 及游戏素材归 Valve 等原权利人所有。本工具为非官方玩家手册。</p>`;
}
function show(k){
 resetExit();
 if(stack.length)stack[stack.length-1].y=dialog.scrollTop;
 stack.push({k,y:0});
 modal();
}
function modal(){
 const current=stack[stack.length-1];
 shade.hidden=false;
 dialog.innerHTML=`<div class="modalbar">${stack.length>1?'<button data-act="pop">‹ 返回上层</button>':'<span>手册　/　'+(current.k==='help'?'说明与设置':tabs[type(current.k)]||'装备详情')+'</span>'}<div><button class="close" data-act="home" aria-label="主页">${svg('home')}</button><button class="close" data-act="close" aria-label="关闭">✕</button></div></div>`+(current.k==='help'?help():detail(current.k));
 dialog.scrollTop=current.y;sync();
}
function closeAll(){stack=[];shade.hidden=true;dialog.innerHTML='';sync()}
function pop(){stack.pop();if(stack.length)modal();else closeAll()}
let toastTimer;
function toast(s,ms=2300){const el=$('#toast');el.textContent=s;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,ms)}
const acts={home,theme:()=>theme(!dark,true),back:()=>move(true),forward:()=>move(false),reset:()=>{page=initial(page.tab);draw()},pop,close:closeAll,help:()=>show('help'),
 pin:()=>send('pin'),exit:()=>send('exit'),lock:()=>send('lock'),key:()=>{$('#key').textContent='按下新组合键，Esc 取消';$('#key').dataset.listen=1}};
document.addEventListener('click',e=>{
 if(blockClick){blockClick=false;e.preventDefault();return}
 resetExit();
 if(e.target===shade)return pop();
 const b=e.target.closest('button');
 if(!b){
   const card=e.target.closest('.card');
   if(card)show(card.querySelector('[data-id]').dataset.id);
   return;
 }
 const d=b.dataset;
 if(d.clear)toast(progress.done(d.clear)?'长按取消通关':'长按标记通关');
 else if(d.act==='sortReset'){
   progress.reset();results();sc.scrollTop=0;toast('已恢复默认顺序，通关标记已保留');
 }else if(d.tab)navigate(initial(d.tab));
 else if(d.open)openPage(d.open);
 else if(d.id)show(d.id);
 else if(d.fee)toast('合成卷轴　'+d.fee+' 金币');
 else if(acts[d.act])acts[d.act]();
});
let press=null,blockClick=false,swipe=null;
function cancel(){
 if(press){clearTimeout(press.timer);press.b.classList.remove('holding')}
 press=null;
}
function finishMark(b){
 const k=b.dataset.clear;
 if(page.k!==k||!b.isConnected)return;
 progress.toggle(k);
 const done=progress.done(k);
 $('.heroTitle').classList.toggle('cleared',done);
 b.outerHTML=mark(k);
 if(!done||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const target=$('.heroTitle .mark'),burst=document.createElement('i');
 burst.className='burst';burst.setAttribute('aria-hidden','true');
 for(let i=0;i<16;i++){
   const dot=document.createElement('i'),angle=i*Math.PI/8;
   dot.style.setProperty('--x',Math.cos(angle)*(52+i%3*12)+'px');
   dot.style.setProperty('--y',Math.sin(angle)*(30+i%3*9)-12+'px');
   burst.appendChild(dot);
 }
 target.appendChild(burst);
 setTimeout(()=>burst.remove(),920);
}
function hideTip(){$('#tip').hidden=true}
window.addEventListener('blur',()=>{cancel();swipe=null;resetExit()});
document.addEventListener('visibilitychange',resetExit);
document.addEventListener('pointerdown',e=>{
 hideTip();cancel();blockClick=false;swipe=null;
 if(e.button===3||e.button===4){e.preventDefault();move(e.button===3);return}
 if(!e.isPrimary||e.button!==0)return;
 if(e.target.closest('[data-act=drag]')){send('drag');return}
 if(android&&e.pointerType==='touch'&&!e.target.closest('input,select'))swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
 const b=e.target.closest('[data-id],[data-clear]');
 if(!b||(b.dataset.id&&type(b.dataset.id)==='item'))return;
 const marking=!!b.dataset.clear;
 if(marking)b.classList.add('holding');
 press={b,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   blockClick=true;swipe=null;cancel();
   if(marking)finishMark(b);else openPage(b.dataset.id);
 },marking?620:480)};
});
document.addEventListener('pointermove',e=>{
 if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)cancel();
 if(e.pointerType!=='mouse'||e.buttons)return;
 const b=e.target.closest('[data-id],[data-fee]');if(!b)return hideTip();
 const t=$('#tip'),k=b.dataset.id,v=I[k];
 t.textContent=k?all[k].n:'合成卷轴　'+b.dataset.fee;
 if(v&&v.recipes.length)t.textContent+='\n'+v.recipes.map(g=>g.map(i=>I[i].n).join(' + ')+(v.fee?' + 卷轴 '+v.fee:'')).join('\n或 ');
 t.hidden=false;t.style.left=Math.max(4,Math.min(e.clientX+12,innerWidth-t.offsetWidth-8))+'px';
 t.style.top=(e.clientY+t.offsetHeight+25>innerHeight?e.clientY-t.offsetHeight-10:e.clientY+18)+'px';
});
document.addEventListener('pointerup',e=>{
 cancel();
 const start=swipe;swipe=null;
 if(!start||e.pointerId!==start.id)return;
 const distance=Math.abs(e.clientX-start.x);
 if(distance>=72&&distance>2*Math.abs(e.clientY-start.y)){
   blockClick=true;
   if(!window.goBack())window.Handbook.exitApp();
 }
});
document.addEventListener('pointercancel',()=>{cancel();swipe=null});
document.addEventListener('scroll',()=>{cancel();swipe=null;hideTip()},true);
document.addEventListener('pointerleave',hideTip);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('auxclick',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
 if($('#key[data-listen]')){
 e.preventDefault();if(e.key==='Escape'){modal();return}
 if(['Alt','Shift','Control','Meta'].includes(e.key))return;
 if(!(e.altKey||e.ctrlKey)||!/^([A-Z0-9]|F([1-9]|1[0-9]|2[0-4]))$/i.test(e.key))return toast('请用 Ctrl 或 Alt 搭配字母、数字或功能键');
 send('key:'+[(e.ctrlKey?2:0)+(e.shiftKey?4:0)+(e.altKey?1:0),e.keyCode].join(','));return;
 }
 if(e.key==='Escape'){if(stack.length)pop();else if(overlay)send('exit');else move(true)}
 if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft')}
 if(e.key==='/'&&!stack.length&&!page.k&&document.activeElement!==q){e.preventDefault();q.focus()}
});
if(win){
 document.body.classList.add('windows');
 $('#opacity').oninput=e=>send('opacity:'+e.target.value);
 win.addEventListener('message',e=>{
 const [cmd,a,b,c]=e.data.split('|');
 if(cmd==='progress'){
 progress.load(a);if(page.tab==='hero'&&!page.k)results();
 }else if(cmd==='state'){
 overlay=a==='1';hotkey=b;document.body.classList.toggle('floating',overlay);$('#opacity').value=c;
 if($('#key'))modal();
 }else if(cmd==='notice')toast(a);
 else if(cmd==='history')move(a==='back');
 });
 send('ready');
}
draw();

