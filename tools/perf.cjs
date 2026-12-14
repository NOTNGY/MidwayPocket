const {chromium}=require('playwright'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href);
  const results=await p.evaluate(async()=>{
   let timings=[];
   function tab(t){document.querySelector('nav [data-tab='+t+']').click()}
   for(let i=0;i<7;i++){
    tab('hero');await new Promise(r=>requestAnimationFrame(r));
    const start=performance.now();tab('memo');
    const height=document.querySelector('#content').offsetHeight;
    timings.push(performance.now()-start);
   }
   return {cards:document.querySelectorAll('.card').length,nodes:document.querySelectorAll('#content *').length,ms:timings.sort((a,b)=>a-b),median:timings[3]};
  });
  console.log(results);
 }finally{await browser.close()}
})();
