const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  let failures=0;
  for(const [site,width,height,mobile] of [['local',1504,1002,false],['local',1366,768,false],['local',390,844,true],['local',844,390,true],['local-other-booklet',1504,1002,false],['published',1504,1002,false]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(site==='published'?'https://jawanzastuartking.github.io/DelbertParis/?layoutTest=20261206':site==='local-other-booklet'?'http://127.0.0.1:8765/?pdf=lodge-magazine-2026.pdf':'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(()=>document.querySelector('#pageStatus')?.textContent?.includes('Page 1 of'),{timeout:90000});
    await page.waitForTimeout(1800);
    const stats=await page.evaluate(()=>{
      const parent=document.querySelector('.stf__parent'),stage=document.querySelector('.book-mount');
      const p=parent.getBoundingClientRect(),s=stage.getBoundingClientRect();
      const cover=document.querySelector('.stf__item.--right .page')||document.querySelector('.page-cover');
      const c=cover?.getBoundingClientRect();
      return {viewport:{width:innerWidth,height:innerHeight},stage:{x:s.x,y:s.y,width:s.width,height:s.height},frame:{x:p.x,y:p.y,width:p.width,height:p.height},cover:c?{x:c.x,y:c.y,width:c.width,height:c.height}:null,zoom:getComputedStyle(stage).transform,status:document.querySelector('#pageStatus').textContent};
    });
    if(site==='published'){
      const assetVersion=await page.locator('script[src*="app.js"]').getAttribute('src');
      console.log('PUBLISHED_ASSET',assetVersion);
      if(!assetVersion?.includes('20261206-verified-fit')){console.error('FAIL published site still serves old script reference');failures++}
    }
    console.log('LAYOUT',JSON.stringify({site,width,height,mobile,...stats,errors}));
    if(!stats.cover||stats.cover.y < 35||stats.cover.y+stats.cover.height > height-35){console.error('FAIL cover not vertically fully visible');failures++}
    if(stats.cover && (stats.cover.x < 0 || stats.cover.x+stats.cover.width > width)){console.error('FAIL cover outside horizontal screen');failures++}
    if(errors.some(e=>!e.includes('404'))){console.error('FAIL JS errors');failures++}
    await page.screenshot({path:'test-'+site+'-'+width+'x'+height+'.png',fullPage:true});
    await page.close();
  }
  await browser.close();
  if(failures)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});