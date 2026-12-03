/* v1.37: Admin login says 'not an admin'; Forgot PIN by email; reset link form */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const m=require('./mock.js')();
let fails=0;const ok=(c,t)=>{console.log((c?'PASS ':'FAIL ')+t);if(!c)fails++};
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/var API_URL='[^']*';/,"var API_URL='https://gas.test/exec';");
(async()=>{
const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:390,height:844},locale:'en-US'});const page=await ctx.newPage();
await page.route('https://gp.test/**',r=>r.fulfill({status:200,contentType:'text/html',body:html}));
await page.route('https://gas.test/**',async r=>{const b=JSON.parse(r.request().postData());await r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(m.call(b))});});
await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));await page.route('https://fonts.gstatic.com/**',r=>r.abort());
await page.goto('https://gp.test/');await page.waitForSelector('#hAdmin');
await page.click('#hAdmin');await page.fill('#adPin','000000');await page.click('#adGo');
await page.waitForFunction(()=>/not an admin/i.test(document.getElementById('vAdmin').innerText));
ok(true,'wrong PIN shows: You are not an admin');
await page.click('#adForgot');await page.waitForFunction(()=>/reset link was sent to ig\*\*\*@ecooils\.com\.my/.test(document.getElementById('vAdmin').innerText));
ok(true,'Forgot PIN says the link went to ig***@ecooils.com.my');
const tok=(/resetpin=([0-9a-f]{64})/.exec(m.ctx.mails.pop().body)||[])[1];
await page.goto('https://gp.test/?resetpin='+tok);await page.waitForSelector('#rsP1');
ok(await page.evaluate(()=>location.search===''),'the token is removed from the address bar');
await page.fill('#rsP1','482915');await page.fill('#rsP2','482916');await page.click('#rsGo');
await page.waitForFunction(()=>/not the same/.test(document.getElementById('vAdmin').innerText));ok(true,'two different PINs are refused');
await page.fill('#rsP1','482915');await page.fill('#rsP2','482915');await page.click('#rsGo');
await page.waitForFunction(()=>/New PIN saved/.test(document.getElementById('vAdmin').innerText));ok(true,'new PIN saved');
await page.fill('#adPin','482915');await page.click('#adGo');await page.waitForSelector('#adOut');ok(true,'login with the new PIN works');
await page.click('#adAudit');await page.waitForFunction(()=>/Every evening/.test(document.getElementById('vAdmin').innerText));ok(true,'Admin Audit screen opens');
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.click('#auAuBack');
await page.waitForSelector('#adAna');await page.click('#adAna');await page.waitForTimeout(1500);await page.waitForFunction(()=>/Timing, material and control/.test(document.getElementById('vAdmin').innerText));ok(true,'Admin Analytics screen opens');
ok(await page.evaluate(()=>/No data yet/.test(document.getElementById('vAdmin').innerText)),'Analytics says No data yet when there are no passes');
await page.evaluate(()=>{const T=Date.parse('2026-12-02T03:00:00Z');AD.ana.today='2026-12-03';AD.ana.rows=[
['MGP-GSB-2612-0001','2026-12-02','GSB','BK 1234 AB','Released',T,T+600000,T+1500000,'Budi','A','Project',0,'',"",[['Steel pipe',10,'Pcs'],['Cable',200,'Meters']],'Scrap'],
['MGP-GSB-2612-0002','2026-12-02','GSB','BK 1234 AB','Released',T,T+60000,T+90000,'Budi','B','Operations',0,'QUICK_RELEASE,AFTER_HOURS','',[['steel pipe',5,'Pcs']],'Rework'],
['MGP-WEN-2612-0001','2026-12-02','WEN','HAND CARRY','Cancelled',T,0,0,'','A','',0,'','Wrong details',[['Laptop',1,'Units']],'Repair'],
['MGP-KKS-2612-0001','2026-12-03','KKS','BL 9 WL','Awaiting signatures',T+86400000,0,0,'','A','Project',1,'','',[],'']];AD.ana.per=30;adminDraw();});
for(const [t,re] of [['time',/Raised to signed copy/],['mat',/Most moved materials/],['ctl',/Control flags on released passes/],['co',/Contractors/]]){await page.click('[data-ant="'+t+'"]');await page.waitForFunction(r=>new RegExp(r,'i').test(document.getElementById('vAdmin').innerText),re.source);ok(true,'Analytics tab '+t+' draws');if(process.env.SHOT)await page.screenshot({path:'/tmp/ana_'+t+'.png',fullPage:true});}
await page.click('[data-anp="7"]');ok(await page.evaluate(()=>!!document.getElementById('anCsv')),'7-day period and CSV button work');
ok(!errs.length,'no page errors in Analytics '+errs.join(' | '));
await br.close();console.log(fails?'FAILURES '+fails:'ALL PASSED');process.exit(fails?1:0);})();
