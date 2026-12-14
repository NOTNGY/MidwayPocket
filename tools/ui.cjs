const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1160,height:800},offline:true});
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
 p.setDefaultTimeout(3500);
 await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href);
 const $=s=>p.locator(s).first();
 assert.equal(await p.locator('.profile').count(),31);
 assert.equal(await p.locator('[data-clear]').count(),0);
 assert(await p.evaluate(()=>document.body.classList.contains('light')));
 await p.screenshot({path:'.work/desktop.png'});
 await $('[data-act=theme]').click();await p.reload();
 assert(!await p.evaluate(()=>document.body.classList.contains('light')));
 await $('[data-act=theme]').click();
 await $('[data-tab=relic]').click();
 assert.equal(await p.locator('.card').count(),31);
 await $('.rowhead').hover();assert.match(await $('#tip').innerText(),/动力鞋/);
 await $('.faces button').hover();assert.match(await $('#tip').innerText(),/矮人直升机/);
 await $('#query').fill('动力鞋');
 await $('.rowhead').click();await $('article .parts button').click();await $('[data-act=pop]').click();await $('[data-act=close]').click();
 const a=await $('.faces button').boundingBox();
 await p.mouse.move(a.x+10,a.y+10);await p.mouse.down();await p.waitForTimeout(600);await p.mouse.up();
 assert.equal(await p.locator('.promo .tile').count(),27);assert.equal(await $('#shade').isVisible(),false);
 await $('.promo button').click();assert(await $('article h3').isVisible());await p.keyboard.press('Escape');
 await $('[data-act=back]').click();assert.equal(await $('#query').inputValue(),'动力鞋');
 await $('[data-act=forward]').click();assert.equal(await p.locator('.picked').count(),7);
 await $('[data-act=home]').click();
 assert.equal(await p.evaluate(()=>past.length),1);
 await $('[data-act=back]').click();
 assert.equal(await p.evaluate(()=>past.length),0);
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>document.querySelector('main').scrollTop=0);
 await p.screenshot({path:'.work/mobile.png'});
 for(const t of ['hero','memo','relic']){
 await $('nav [data-tab='+t+']').click();
 assert.equal(await p.evaluate(()=>document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth),true);
 }
 await $('nav [data-tab=memo]').click();assert.equal(await $('#count b').innerText(),'184');
 assert(await p.locator('.memo.card').count()<184);
 await p.screenshot({path:'.work/memo.png'});
 const last=await p.evaluate(()=>M[ms[ms.length-1]].n);
 await $('#query').fill(last);
 assert((await $('#content').innerText()).includes(last));
 await $('#query').fill('');
 for(let i=0;i<24&&await p.locator('.memo.card').count()<184;i++){
  await p.evaluate(()=>sc.scrollTop=sc.scrollHeight);await p.waitForTimeout(70);
 }
 assert.equal(await p.locator('.memo.card').count(),184);
 await p.evaluate(()=>sc.scrollTop=0);
 await $('#heroFilter').selectOption('axe');await $('#kind').selectOption('专属');assert.equal(await p.locator('.card').count(),4);
 await $('.faces button').click();await $('article .cta').click();assert.equal(await $('h1').textContent(),'斧王');
 await p.evaluate(()=>{for(const h in H)hero(h);for(const k in all)detail(k)});
 await $('nav [data-tab=hero]').click();
 const first=()=>$('.profile [data-open]').getAttribute('data-open');
 assert.equal(await first(),'axe');
 const hold=async selector=>{
  const b=await $(selector).boundingBox();await p.mouse.move(b.x+10,b.y+10);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();
 };
 await $('[data-open=axe]').click();
 await $('.mark').click();assert.equal(await $('.mark').getAttribute('aria-pressed'),'false');
 await hold('.mark');assert.equal(await $('.mark').getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('.burst i').count(),16);
 await $('.heroTitle .cta').click();
 assert.equal(await p.locator('.profile').last().locator('[data-open]').getAttribute('data-open'),'axe');
 await $('[data-open=kez]').click();await hold('.mark');await hold('.mark');
 await $('.heroTitle .cta').click();
 assert.equal(await first(),'kez');
 await p.reload();await $('nav [data-tab=hero]').click();assert.equal(await first(),'kez');
 await p.screenshot({path:'.work/roster.png'});
 await $('[data-act=sortReset]').click();
 assert.equal(await first(),'gyrocopter');
 assert.equal(await p.locator('.profile.cleared').count(),1);
 await $('[data-open=axe]').click();await hold('.mark');await $('.heroTitle .cta').click();
 assert.equal(await p.locator('.profile.cleared').count(),0);
 assert.deepEqual(await p.evaluate(()=>Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)),[]);
 assert.deepEqual(errors,[]);console.log('Offline UI OK');
 const phone=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},offline:true});
 phone.setDefaultTimeout(4000);
 phone.on('pageerror',e=>errors.push(e.message));
 await phone.addInitScript(()=>{
   window.Handbook={read:()=>localStorage.getItem('test'),save:s=>{localStorage.setItem('test',s);return true},
     isDark:()=>localStorage.getItem('dark')==='true',setDark:on=>localStorage.setItem('dark',on),exitApp:()=>window.exited=true};
 });
 await phone.goto(p.url());
 const tap=s=>phone.locator(s).first().tap();
 await tap('[data-act=help]');assert(!/Alt|鼠标/.test(await phone.locator('article').innerText()));
 await tap('[data-act=close]');await tap('[data-act=theme]');await phone.reload();
 assert(!await phone.evaluate(()=>document.body.classList.contains('light')));
 await tap('[data-act=theme]');
 for(const tab of ['memo','relic','hero']){
  await tap('[data-tab='+tab+']');assert.equal(await phone.evaluate(()=>past.length),0);
 }
 await tap('[data-open=axe]');
 const session=await phone.context().newCDPSession(phone);
 const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const mark=await phone.locator('.mark').boundingBox();
 await touch('touchStart',mark.x+10,mark.y+12);await phone.waitForTimeout(730);await touch('touchEnd');
 assert.equal(await phone.locator('.mark').getAttribute('aria-pressed'),'true');
 await phone.evaluate(()=>{ openPage('item_dc_vambrace');openPage('kez');show('item_dc_apex');show('item_dc_vambrace');show('item_bracer') });
 assert.deepEqual(await phone.evaluate(()=>[past.length,stack.length]),[2,3]);
 await tap('[data-act=pop]');assert.deepEqual(await phone.evaluate(()=>[past.length,stack.length]),[2,2]);
 const swipe=async reverse=>{
   const x=reverse?285:85,y=435;
   await touch('touchStart',x,y);
   for(let i=1;i<=5;i++)await touch('touchMove',x+(reverse?-1:1)*i*30,y);
   await touch('touchEnd');await phone.waitForTimeout(60);
 };
 await swipe(false);assert.deepEqual(await phone.evaluate(()=>[past.length,stack.length]),[2,0]);
 await swipe(true);assert.equal(await phone.evaluate(()=>page.k),'item_dc_vambrace');
 await swipe(false);assert.equal(await phone.evaluate(()=>page.k),'');
 await tap('[data-act=forward]');await tap('[data-act=home]');
 assert.deepEqual(await phone.evaluate(()=>[page.tab,past.length,future.length]),['hero',0,0]);
 await swipe(true);assert.equal(await phone.locator('#toast').innerText(),'再次滑动退出');
 await swipe(false);assert(await phone.evaluate(()=>window.exited));
 for(const w of [320,360,412,860]){
   await phone.setViewportSize({width:w,height:800});
   assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&sc.scrollWidth<=sc.clientWidth),String(w));
 }
 await phone.evaluate(()=>{window.exited=false;home();openPage('kez');openPage('item_dc_vambrace');show('item_dc_apex');show('item_dc_vambrace');show('item_bracer')});
 assert.deepEqual(await phone.evaluate(()=>{
  const history=[];
  for(let i=0;i<5;i++)history.push([window.goBack(),stack.length,past.length]);
  return history;
 }),[[true,0,2],[true,0,1],[true,0,0],[true,0,0],[false,0,0]]);
 assert.deepEqual(errors,[]);console.log('Android touch, theme, home, exit, modal depth and history OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})

