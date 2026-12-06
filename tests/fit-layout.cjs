const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  let failures=0;
  for(const [width,height,mobile] of [[1504,1002,false],[1366,768,false],[390,844,true],[844,390,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#pageStatus')?.textContent?.includes('Page 1 of'),{timeout:90000});
    await page.waitForTimeout(1800);
    const stats=await page.evaluate(()=>{
      const parent=document.querySelector('.stf__parent'),stage=document.querySelector('.book-mount');
      const p=parent.getBoundingClientRect(),s=stage.getBoundingClientRect();
      const cover=document.querySelector('.stf__item.--right .page')||document.querySelector('.page-cover');
      const c=cover?.getBoundingClientRect();
      return {viewport:{width:innerWidth,height:innerHeight},stage:{x:s.x,y:s.y,width:s.width,height:s.height},frame:{x:p.x,y:p.y,width:p.width,height:p.height},cover:c?{x:c.x,y:c.y,width:c.width,height:c.height}:null,zoom:getComputedStyle(stage).transform,status:document.querySelector('#pageStatus').textContent};
    });
    console.log('LAYOUT',JSON.stringify({width,height,mobile,...stats,errors}));
    if(!stats.cover||stats.cover.top < 35||stats.cover.bottom > height-35){console.error('FAIL cover not vertically fully visible');failures++}
    if(stats.cover && Math.abs((stats.cover.left+stats.cover.right)/2-width/2)>Math.max(70,width*.11)){console.error('FAIL cover not horizontally centered');failures++}
    if(errors.length){console.error('FAIL JS errors');failures++}
    await page.screenshot({path:'test-'+width+'x'+height+'.png',fullPage:true});
    await page.close();
  }
  await browser.close();
  if(failures)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});