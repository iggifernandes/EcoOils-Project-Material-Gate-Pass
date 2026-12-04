const m=require('./mock.js')();
let fails=0;const ok=(c,t)=>{console.log((c?'PASS ':'FAIL ')+t);if(!c)fails++};
const jpg=Buffer.concat([Buffer.from([255,216,255,224]),Buffer.alloc(3000,7)]).toString('base64');
const photos={front:jpg,load:jpg};
const base={action:'create',purpose:'A',carrier:'Budi Santoso',icNo:'KTP 1271012345678901',company:'GSB',vehicle:'bk 1234 xy',purposeText:'Return rejected pipes to supplier',dept:'Stores',icRep:'Andi Wijaya',icPos:'Store lead',icPhone:'+62 812 3456 7890',items:[{item:'Carbon steel pipe 6in',qty:12,unit:'pcs'},{item:'Gasket',qty:40,unit:'pcs'}],photos,hp:''};
const cfg=m.call({action:'config'});
ok(cfg.ok&&cfg.companies.join()==='GSB,WEN,KKS,PBS,EcoOils (Project),EcoOils (Operations)'&&cfg.depts.length===4&&cfg.maxItems===15,'config lists companies and departments');
ok(m.props.ADMIN_PIN&&/^\d{6}$/.test(m.props.ADMIN_PIN)&&m.props.BRIDGE_SECRET.length>=32,'setup made ADMIN_PIN and BRIDGE_SECRET');
const r1=m.call(base);
ok(r1.ok&&/^MGP-[A-Z0-9]+-\d{4}-0001$/.test(r1.ref)&&r1.token.length===32,'create returns server serial '+r1.ref);
const r2=m.call(base);
ok(r2.ok&&r2.ref.endsWith('-0002'),'second pass gets the next serial '+r2.ref);
ok(m.sheets.Passes.rows[1][7]==='BK 1234 XY'&&m.sheets.Passes.rows[1][13]==='Awaiting signatures'&&m.sheets.Passes.rows[1][14]!==r1.token,'vehicle upper-cased, status Awaiting signatures, token stored hashed only');
ok(m.sheets.Items.rows.length===1+4&&m.sheets.Items.rows[1][2]==='Carbon steel pipe 6in','items stored');
ok(Object.keys(m.files).length===4,'2 photos per pass saved to Drive');
// validation
ok(m.call({...base,hp:'x'}).err==='bad','honeypot refused');
ok(m.call({...base,vehicle:''}).err==='bad_vehicle','vehicle required');
ok(m.call({...base,items:[]}).err==='bad_items','items required');
ok(m.call({...base,items:Array(16).fill({item:'x1',qty:1})}).err==='bad_items','max 15 items');
ok(m.call({...base,items:[{item:'ab',qty:-1}]}).err==='bad_items','qty must be positive');
ok(m.call({...base,photos:{...photos,load:'AAAA'}}).err==='bad_photo','2 real jpeg photos required');
ok(m.call({...base,dept:'Kitchen'}).err==='bad_dept'&&m.call({...base,dept:'Operations - Kitchen'}).err==='bad_dept','department must be on the list');
ok(cfg.deptGroups.Project.includes('HR')&&cfg.deptGroups.Operations.includes('HR')&&cfg.deptGroups.Project.includes('HSSE')&&cfg.deptGroups.Operations.includes('Plant Operations'),'config returns Project and Operations department lists');
ok(m.call({...base,dept:'Project - Laboratory'}).err==='bad_dept','a department of the other section is refused');
ok(m.call({...base,purpose:'C'}).err==='bad_purpose','purpose A or B');
// token protection
ok(m.call({action:'get',ref:r1.ref,token:'wrong'}).err==='notfound','wrong token cannot read');
const g=m.call({action:'get',ref:r1.ref,token:r1.token});
ok(g.ok&&g.pass.items.length===2&&g.pass.status==='Awaiting signatures'&&g.pass.icNo==='KTP 1271012345678901','right token reads the pass');
// verify page is public and minimal
const v=m.call({action:'verify',ref:r1.ref});
ok(v.ok&&v.found&&v.status==='Awaiting signatures'&&v.ready===false&&!('carrier' in v)&&!('icNo' in v)&&!JSON.stringify(v).includes('Budi'),'public verify shows status only, no names or ID numbers');
ok(m.call({action:'verify',ref:'MGP-0000-9999'}).found===false,'unknown reference not found');
// guard cannot release before the signed copy is uploaded
const sec=m.props.BRIDGE_SECRET;
ok(m.call({action:'b_list',secret:'bad'}).err==='auth','bridge refuses a wrong secret');
ok(m.call({action:'b_list',secret:sec}).n===0,'nothing pending before signed copy');
let rel=m.call({action:'b_release',secret:sec,ref:r1.ref,by:'Dedi',decision:'release'});
ok(rel.err==='not_ready','cannot release without signed copy');
// upload signed copy
ok(m.call({action:'signed',ref:r1.ref,token:'bad',photos:[jpg]}).err==='notfound','signed upload needs the token');
ok(m.call({action:'signed',ref:r1.ref,token:r1.token,photos:['AAAA']}).err==='bad_photo','signed copy must be an image');
const s=m.call({action:'signed',ref:r1.ref,token:r1.token,photos:[jpg,jpg]});
ok(s.ok&&s.status==='Pending release','signed copy uploaded, pending release');
const pl=m.call({action:'b_list',secret:sec});
ok(pl.n===1&&pl.list[0].ref===r1.ref,'pending list shows the pass');
const bg=m.call({action:'b_get',secret:sec,ref:r1.ref});
ok(bg.ok&&bg.ready&&bg.images.front.startsWith('data:image/jpeg;base64,')&&bg.images.signed.length===2&&bg.pass.carrier==='Budi Santoso','guard get returns pass, 2 views and signed copy images');
// reject needs reason, release logs guard
ok(m.call({action:'b_release',secret:sec,ref:r1.ref,by:'Dedi',decision:'reject'}).err==='need_reason','reject needs a reason');
rel=m.call({action:'b_release',secret:sec,ref:r1.ref,by:'Dedi',role:'Security Guard',decision:'release',lat:3.13,lng:99.35,acc:9,checks:{plate:true}});
ok(rel.ok&&rel.status==='Released','released');
const row=m.sheets.Passes.rows[1];
ok(row[23]==='Dedi'&&row[13]==='Released'&&row[26]===3.13,'release records guard name, time and location');
ok(m.call({action:'b_release',secret:sec,ref:r1.ref,by:'Other',decision:'release'}).err==='already_released','second release refused with who and when');
ok(m.call({action:'verify',ref:r1.ref}).status==='Released','verify shows Released');
ok(m.call({action:'signed',ref:r1.ref,token:r1.token,photos:[jpg]}).err==='not_open','cannot upload after release');
ok(m.call({action:'cancel',ref:r1.ref,token:r1.token}).err==='not_open','cannot cancel after release');
// cancel before release
const c=m.call({action:'cancel',ref:r2.ref,token:r2.token,reason:'wrong items'});
ok(c.ok&&m.call({action:'verify',ref:r2.ref}).status==='Cancelled','IC can cancel an open pass');
ok(m.call({action:'a_reactivate',pin:'000000',ref:r2.ref}).ok!==true,'re-activate needs the Admin PIN');
ok(m.call({action:'a_reactivate',pin:m.props.ADMIN_PIN,ref:r1.ref}).err==='not_cancelled','only a Cancelled pass can be re-activated');
const ra=m.call({action:'a_reactivate',pin:m.props.ADMIN_PIN,ref:r2.ref});
ok(ra.ok&&ra.status==='Awaiting signatures'&&!ra.dateMoved&&m.call({action:'verify',ref:r2.ref}).status==='Awaiting signatures','Admin re-activates a cancelled pass today -> Awaiting signatures');
ok(m.call({action:'a_get',pin:m.props.ADMIN_PIN,ref:r2.ref}).log.some(l=>l.ev==='REACTIVATED_ADMIN'),'re-activation is in the audit log');
m.call({action:'cancel',ref:r2.ref,token:r2.token,reason:'again'});
{const rw=m.sheets.Passes.rows.find(r=>r[0]===r2.ref);const di=m.ctx.PC['Date'];rw[di]='2026-01-05';
 const rb=m.call({action:'a_reactivate',pin:m.props.ADMIN_PIN,ref:r2.ref});
 ok(rb.ok&&rb.dateMoved&&rb.date===m.ctx.ymd_(Date.now())&&rb.status==='Awaiting signatures','an old cancelled pass is re-activated with today as its date ('+rb.date+')');}
// reject path
const r3=m.call(base);m.call({action:'signed',ref:r3.ref,token:r3.token,photos:[jpg]});
const rj=m.call({action:'b_release',secret:sec,ref:r3.ref,by:'Rian',decision:'reject',reason:'quantity does not match'});
ok(rj.ok&&rj.status==='Rejected'&&m.call({action:'verify',ref:r3.ref}).status==='Rejected','guard can reject with a reason');
// expiry
const r4=m.call(base);m.call({action:'signed',ref:r4.ref,token:r4.token,photos:[jpg]});
const real=Date.now.bind(Date);Date.now=()=>real()+26*3600000;
ok(m.call({action:'verify',ref:r4.ref}).status==='Expired'&&m.call({action:'b_list',secret:sec}).n===0,'pass is valid only on the day it was issued; next day it expires and leaves the pending list');
ok(m.call({action:'b_release',secret:sec,ref:r4.ref,by:'Dedi',decision:'release'}).err==='expired','expired pass cannot be released');
Date.now=real;
// mine + find
const mi=m.call({action:'mine',list:[{ref:r1.ref,token:r1.token},{ref:r2.ref,token:'bad'}]});
ok(mi.list[0].status==='Released'&&mi.list[1].gone===true,'my passes: right token shows status, wrong token hidden');
ok(m.call({action:'find',ref:r1.ref,vehicle:'x'}).err==='notfound','find needs the right vehicle');
const f=m.call({action:'find',ref:r1.ref,vehicle:'BK1234XY'});
ok(f.ok&&f.token!==r1.token&&m.call({action:'get',ref:r1.ref,token:f.token}).ok&&!m.call({action:'get',ref:r1.ref,token:r1.token}).ok,'find by reference + vehicle gives this phone a fresh token and retires the old one');
// admin
ok(m.call({action:'a_list',pin:'000000'}).err==='pin','admin needs the PIN');
const al=m.call({action:'a_list',pin:m.props.ADMIN_PIN});
ok(al.ok&&al.list.length===4&&al.counts.Released===1,'admin list and counts');
const ag=m.call({action:'a_get',pin:m.props.ADMIN_PIN,ref:r1.ref});
ok(ag.ok&&ag.links.front.startsWith('https://drive')&&ag.log.some(x=>x.ev==='RELEASED'),'admin get has Drive links and audit trail');
const dd=m.call({action:'a_dash',pin:m.props.ADMIN_PIN});
ok(dd.ok&&dd.rows.length===4&&dd.total===4&&dd.rows[0].length===10&&/^\d{4}-\d\d-\d\d$/.test(dd.today)&&m.call({action:'a_dash',pin:'000000'}).err==='pin','admin dashboard rows (a_dash) need the PIN');
// daily cap
m.sheets.Config.rows.forEach(r=>{if(r[0]==='COMPANY_DAILY_CAP')r[1]='2'});
ok(m.call({...base,company:'WEN'}).ok&&m.call({...base,company:'WEN'}).ok&&m.call({...base,company:'WEN'}).err==='daily_cap','daily cap per company');
// retry with the same client id does not create a second pass
const before=m.sheets.Passes.rows.length;
const c1=m.call({...base,company:'KKS',cid:'abc123'}),c2=m.call({...base,company:'KKS',cid:'abc123'});
ok(c1.ok&&c2.ok&&c2.dup&&c1.ref===c2.ref&&m.sheets.Passes.rows.length===before+1&&m.call({action:'get',ref:c2.ref,token:c2.token}).ok,'same client id = same pass (lost reply retry), fresh token');
{const r=m.call({...base,company:'PBS',dept:'Operations - Laboratory'});ok(r.ok&&m.sheets.Passes.rows[m.sheets.Passes.rows.length-1].includes('Operations - Laboratory'),'Operations - Laboratory is accepted and stored');}
// v1.13: a Date cell (Sheets auto-converts '2026-11-14') is read back as YYYY-MM-DD
{const P=m.sheets.Passes.rows;const row=P[P.length-1];const keep=row[2];row[2]=new Date(Date.parse(keep+'T00:00:00+07:00'));
const g=m.call({action:'a_list',pin:m.props.ADMIN_PIN});ok(g.list[0].date===keep&&/^\d{4}-\d\d-\d\d$/.test(g.list[0].date),'a Date cell in the Sheet is read back as '+keep+' (got '+g.list[0].date+')');row[2]=keep;}
// v1.14: no site-wide 'busy' limit on create (it blocked real users and counted failed tries)
{let allOk=true;for(let i=0;i<35;i++){const r=m.call({...base,company:'WEN',dept:'Kitchen'});if(r.err==='busy')allOk=false;}ok(allOk,'35 quick attempts are never answered with busy');}
// lookup (v1.4)
const lk1=m.call({action:'lookup',q:r1.ref.toLowerCase()});
ok(lk1.ok&&lk1.list.length===1&&lk1.list[0].ref===r1.ref&&!JSON.stringify(lk1).match(/Budi|KTP|SIM|photo/i),'lookup by pass number returns status-level facts only');
const lk2=m.call({action:'lookup',q:'https://x.test/app/?v='+r1.ref});
ok(lk2.ok&&lk2.list.length===1,'lookup accepts the QR text (URL with the reference)');
const idRow=m.sheets.Passes.rows.find(r=>String(r[0])===r1.ref);const idDigits=String(idRow[5]).replace(/\D/g,'');
const lk3=m.call({action:'lookup',q:idDigits.replace(/(\d{4})/g,'$1 ')});
ok(lk3.ok&&lk3.list.some(x=>x.ref===r1.ref)&&!JSON.stringify(lk3).includes(idDigits),'lookup by KTP/SIM number (spaces ignored) finds the pass and never returns the number');
ok(m.call({action:'lookup',q:'12345'}).err==='bad_query'&&m.call({action:'lookup',q:'MGP-ZZZ-2610-9999'}).list.length===0,'lookup rejects junk and says nothing for an unknown pass');
// admin delete (v1.4)
ok(m.call({action:'a_delete',pin:'000000',refs:[r1.ref]}).err==='pin','delete needs the Admin PIN');
const nPass=m.sheets.Passes.rows.length,nItems=m.sheets.Items.rows.length;
const dl=m.call({action:'a_delete',pin:m.props.ADMIN_PIN,refs:[r2.ref,r3.ref]});
ok(dl.ok&&dl.deleted.length===2&&m.sheets.Passes.rows.length===nPass-2&&m.sheets.Items.rows.length<nItems&&!m.sheets.Items.rows.slice(1).some(r=>r[0]===r2.ref||r[0]===r3.ref),'admin delete removes the pass rows and their item rows');
ok(m.trashed.includes(r2.ref)&&m.call({action:'verify',ref:r2.ref}).found===false&&m.call({action:'a_log',pin:m.props.ADMIN_PIN}).log.some(l=>l.ev==='DELETED_ADMIN'&&l.ref===r2.ref),'Drive folder goes to Trash, pass is gone, deletion is in the audit log');
m.sheets.Config.rows.forEach(r=>{if(r[0]==='COMPANY_DAILY_CAP')r[1]='40'});
// v1.15: EVERY department the app offers must be accepted (long ones such as 'Operations - Maintenance (Electrical and Instrument)' were cut at 40 characters and refused as bad_dept)
{const bad=[];let n=0;['Project','Operations'].forEach(s=>cfg.deptGroups[s].forEach(d=>{const r=m.call({...base,company:['GSB','WEN','KKS','PBS'][n%4],cid:'dd'+(n++),dept:s+' - '+d});if(!r.ok)bad.push(s+' - '+d+' => '+r.err)}));ok(n>=20&&!bad.length,'all '+n+' offered departments are accepted '+bad.join('; '));}
// v1.16: courier pass (no KTP/SIM number)
ok(cfg.courier===true,'config announces courier support');
{const c1=m.call({...base,company:'PBS',cid:'cr1',carrier:'Slamet Riyadi',icNo:'COURIER JNE AWB JNE0012345678 | REP Budi Santoso (KTP 1234567890123456)',purposeText:'Return rejected pipes | Vendor: PT Maju | Ref: PO-77'});
ok(c1.ok,'courier pass is accepted: '+(c1.err||c1.ref));
{const r2=m.call({...base,company:'PBS',cid:'cr2',icNo:'COURIER J&T | REP Budi Santoso (KTP 1234567890123456)'});ok(r2.ok,'courier without waybill is accepted '+r2.err);}
ok(m.call({...base,company:'PBS',cid:'cr3',icNo:'COURIER X | REP Budi Santoso (KTP 1234567890123456)'}).err==='bad_icno','courier company must be at least 2 characters');
ok(m.call({...base,company:'PBS',cid:'cr4',icNo:'COURIER JNE AWB ab | REP Budi Santoso (KTP 1234567890123456)'}).err==='bad_icno','waybill must be 4 to 30 characters');
{const r5=m.call({...base,company:'PBS',cid:'cr5',icNo:'COURIER JNE <b> | REP Budi Santoso (KTP 1234567890123456)'});const g=m.call({action:'a_list',pin:m.props.ADMIN_PIN}).list[0];ok(r5.err==='bad_icno'||!/[<>]/.test(JSON.stringify(g)),'odd characters never reach the sheet');}
ok(m.call({...base,company:'PBS',cid:'cr7',icNo:'COURIER JNE AWB 1234 AWB 5678 | REP Budi Santoso (KTP 1234567890123456)'}).err==='bad_icno','only one waybill part is allowed');
ok(m.call({...base,company:'PBS',cid:'cr8',icNo:'COURIER JNE AWB JNE0012345678'}).err==='bad_icno','a courier pass without the EcoOils rep name and ID is refused');
{const o1=m.call({...base,company:'PBS',cid:'do1',dept:'Project - Other: Fire Station (Site)'});ok(o1.ok,'dept: Project - Other: free text accepted');
ok(m.call({...base,company:'PBS',cid:'do2',dept:'Operations - Other: X'}).err==='bad_dept','dept: free text too short refused');
ok(m.call({...base,company:'PBS',cid:'do3',dept:'Other: Fire Station'}).err==='bad_dept','dept: free text needs Project or Operations');
ok(m.call({...base,company:'PBS',cid:'do4',dept:'Project - Other: =HYPERLINK("x";1)'}).err==='bad_dept','dept: odd characters refused (quotes, semicolons)');
ok(m.call({action:'config'}).deptOther===true,'config says deptOther');}
ok(m.call({...base,company:'PBS',cid:'cr9',icNo:'COURIER JNE | REP Budi Santoso (ID E-1234)'}).err==='bad_icno','EcoOils rep must give a valid KTP (16) or SIM (12) number, a staff ID is not accepted');
ok(m.call({...base,company:'PBS',cid:'cr6',icNo:'KTP 123'}).err==='bad_icno','a KTP still needs 16 digits');}

const nx=m.call({...base,company:'GSB'});
ok(nx.ok&&!nx.ref.endsWith('-0002')&&!nx.ref.endsWith('-0003'),'a deleted number is never reused: '+nx.ref);
// QR key: scanning the paper QR can upload the first signed copy (v1.5)
m.sheets.Config.rows.forEach(r=>{if(r[0]==='COMPANY_DAILY_CAP')r[1]='40'});
const q1=m.call({...base,company:'KKS'});
ok(q1.ok&&/^[0-9a-f]{12}$/.test(q1.qk)&&m.call({action:'get',ref:q1.ref,token:q1.token}).pass.qk===q1.qk,'create and get hand out the QR key');
ok(m.call({action:'verify',ref:q1.ref,k:q1.qk}).upload===true&&m.call({action:'verify',ref:q1.ref,k:'000000000000'}).upload===false&&m.call({action:'verify',ref:q1.ref}).upload===false,'verify tells the scanner to upload only with the right key');
ok(JSON.stringify(m.call({action:'verify',ref:q1.ref,k:q1.qk})).indexOf('Budi')<0,'verify with the key still shows no names');
ok(m.call({action:'signed',ref:q1.ref,k:'bad',photos:[jpg]}).err==='notfound','wrong QR key cannot upload');
const qs=m.call({action:'signed',ref:q1.ref,k:q1.qk,photos:[jpg]});
ok(qs.ok&&qs.status==='Pending release'&&m.call({action:'a_get',pin:m.props.ADMIN_PIN,ref:q1.ref}).log.some(l=>l.ev==='SIGNED_UPLOADED'&&/via QR scan/.test(l.d)),'scan + key uploads the signed copy and the audit trail says via QR scan');
ok(m.call({action:'signed',ref:q1.ref,k:q1.qk,photos:[jpg]}).err==='not_open'&&m.call({action:'verify',ref:q1.ref,k:q1.qk}).upload===false,'the QR key cannot replace a signed copy that is already there');
// EcoOils company entries (v1.7)
m.sheets.Config.rows.forEach(r=>{if(r[0]==='COMPANY_DAILY_CAP')r[1]='40'});
const ep=m.call({...base,company:'EcoOils (Project)'}),eo=m.call({...base,company:'EcoOils (Operations)'});
ok(ep.ok&&/^MGP-EOP-\d{4}-0001$/.test(ep.ref)&&eo.ok&&/^MGP-EOO-\d{4}-0001$/.test(eo.ref),'EcoOils (Project) and (Operations) get their own codes and numbering: '+ep.ref+' '+eo.ref);
// v1.9: phone numbers starting with + (and other text starting with = + - @) must stay text in the Sheet
const ph1=m.call({...base,icPhone:'+62 812 3456 7890',carrier:'=SUM(1)',items:[{item:'=cmd',qty:1,unit:'Pcs'}]});
const g1=m.call({action:'a_get',ref:ph1.ref,pin:m.props.ADMIN_PIN});
ok(ph1.ok&&g1.ok&&g1.pass.icPhone==='+62 812 3456 7890'&&g1.pass.carrier==='=SUM(1)'&&g1.pass.items[0].item==='=cmd','phone +62... and text starting with = stay text (no #ERROR!): '+JSON.stringify([g1.pass&&g1.pass.icPhone,g1.pass&&g1.pass.carrier]));
// an older pass whose phone already became a formula: repairPhones brings the number back
const prow=m.sheets.Passes.rows.find(r=>r[0]===ph1.ref);const pc=m.ctx.PC['IC rep phone'];
m.sheets.Passes.rows.forEach((r,i)=>{if(r[0]===ph1.ref){r[pc]='#ERROR!';m.sheets.Passes.fm[(i+1)+','+(pc+1)]='=+62 812 3456 7890'}});
const rp=m.ctx.repairPhones();const g2=m.call({action:'a_get',ref:ph1.ref,pin:m.props.ADMIN_PIN});
ok(g2.pass.icPhone==='+62 812 3456 7890','repairPhones restores an old #ERROR! phone: '+rp+' -> '+g2.pass.icPhone);

console.log(fails?'FAILED '+fails:'ALL PASSED');
// v1.10: up to 4 optional extra photos
const xp=m.call({...base,photos:{...base.photos,x1:base.photos.front,x2:base.photos.load}});
ok(xp.ok,'create with 2 extra photos works: '+JSON.stringify(xp).slice(0,80));
const xa=m.call({action:'photos',ref:xp.ref,pin:m.props.ADMIN_PIN});
ok(xa.ok&&xa.images.front&&xa.images.load&&xa.images.x1&&xa.images.x2&&!xa.images.x3,'the pass returns front, load, x1, x2 only');
const xb=m.call({...base,photos:{...base.photos,x1:'notajpeg'+'A'.repeat(3000)}});
ok(!xb.ok&&xb.err==='bad_photo'&&xb.view==='x1','a broken extra photo is refused: '+JSON.stringify(xb));
const xc=m.call(base);const xd=m.call({action:'photos',ref:xc.ref,pin:m.props.ADMIN_PIN});
ok(xc.ok&&xd.ok&&!xd.images.x1,'a pass without extras still works');
// ---- Admin PIN reset by email (Code.gs v1.20)
const oldPin=m.props.ADMIN_PIN;
ok(m.call({action:'a_list',pin:'000000'}).err==='pin','a wrong PIN is refused with err pin');
const f1=m.call({action:'a_forgot'});
const mail=m.ctx.mails[m.ctx.mails.length-1];
ok(f1.ok&&/^ig\*\*\*@ecooils\.com\.my$/.test(f1.masked)&&mail.to==='ignatius.ambrosio@ecooils.com.my','reset link goes only to the HSSE manager address, masked in the reply');
const tok=(/resetpin=([0-9a-f]{64})/.exec(mail.body)||[])[1];
ok(!!tok&&mail.body.indexOf(oldPin)<0,'the mail holds a 64-hex token and never the old PIN');
ok(m.call({action:'a_reset',token:'0'.repeat(64),newPin:'123456'}).err==='badtoken','a wrong token is refused');
ok(m.call({action:'a_reset',token:tok,newPin:'12345'}).err==='badpin','a PIN that is not 6 digits is refused');
const rr1=m.call({action:'a_reset',token:tok,newPin:'482915'});
ok(rr1.ok&&!m.props.ADMIN_PIN&&m.props.ADMIN_PIN_HASH&&m.props.ADMIN_PIN_HASH.indexOf('482915')<0,'reset stores only a hash and deletes the plain PIN');
ok(m.call({action:'a_list',pin:oldPin}).err==='pin'&&m.call({action:'a_list',pin:'482915'}).ok,'old PIN stops, new PIN works');
ok(m.call({action:'a_reset',token:tok,newPin:'111111'}).err==='badtoken','the link works only once');
m.call({action:'a_forgot'});m.call({action:'a_forgot'});
ok(m.call({action:'a_forgot'}).err==='busy','a 4th request in an hour is refused');

// ---- Daily audit (Code.gs v1.21)
{
const cf=m.sheets.Config;cf.rows.push(['AUDIT_OPEN_H','0'],['AUDIT_CLOSE_H','24'],['AUDIT_MIN','2'],['AUDIT_MAX','2'],['AUDIT_PCT','10']);
const P=m.sheets.Passes,IX=h=>m.ctx.PC[h];const made=[];P.rows.forEach(r=>{if(r[IX('Status')]==='Released')r[IX('Decided ms')]=Number(r[IX('Decided ms')])-3*86400000;});
['WEN','KKS','PBS','WEN','KKS'].forEach((co,i)=>{
  const c=m.call({...base,company:co,cid:'aud'+i+Math.random(),vehicle:'BK '+(100+i)+' AU',icNo:'KTP 99710123456789'+('0'+i).slice(-2)});
  if(!c.ok){ok(false,'audit setup create '+i+' '+JSON.stringify(c));return;}
  m.call({action:'signed',ref:c.ref,token:c.token,photos:[jpg,jpg]});
  m.call({action:'b_release',secret:sec,ref:c.ref,by:'Guard '+(i%2?'B':'A'),role:'Security Guard',decision:'release'});
  made.push(c.ref);});
ok(made.length===5,'5 passes released for the audit test');
// make 4 of them look clean: signed copy scanned 10 minutes before release; the 5th stays a QUICK_RELEASE
made.slice(0,4).forEach(ref=>{const r=P.rows.find(x=>x[0]===ref);r[IX('Signed ms')]=Number(r[IX('Decided ms')])-600000;});
const ad=m.ctx.auditDaily();
ok(ad.ok&&ad.released===5&&ad.assigned===3,'auditDaily: 1 flagged + 2 sample of 4 clean = 3 assigned (got '+JSON.stringify(ad)+')');
const A=m.sheets.Audit.rows.slice(1);if(process.env.DBG)console.log(JSON.stringify(A.map(x=>[x[1],x[2],x[3],x[4]])));
const quick=A.find(x=>x[1]===made[4]);
ok(quick&&quick[2]==='Flag'&&quick[3]==='Major'&&/QUICK_RELEASE/.test(quick[4]),'the quick release is flagged Major');
ok(A.filter(x=>x[2]==='Random sample'&&x[3]==='Compliant').length===2,'two clean passes were drawn at random');
ok(m.ctx.mails[m.ctx.mails.length-1].to==='ignatius.ambrosio@ecooils.com.my'&&/1 MAJOR/.test(m.ctx.mails[m.ctx.mails.length-1].subject),'owner gets the daily mail with the major flag');
const ad2=m.ctx.auditDaily();ok(ad2.assigned===0,'running it again assigns nothing twice '+JSON.stringify(ad2));
const L=m.call({action:'b_audit_list',secret:sec});
ok(L.ok&&L.n===3&&L.list.every(x=>x.company&&x.vehicle&&x.releasedBy),'bridge lists the 3 open audits with pass details');
ok(m.call({action:'b_audit_list',secret:'bad'}).err==='auth','audit list needs the bridge secret');
const t0=L.list.find(x=>x.ref===made[4]);
ok(m.call({action:'b_audit_done',secret:sec,ref:t0.ref,by:t0.releasedBy,role:'Danru',paper:'yes',photos:'yes',items:'yes'}).err==='own_release','nobody audits a pass released by himself');
ok(m.call({action:'b_audit_done',secret:sec,ref:t0.ref,by:'Irsan',role:'Danru',paper:'yes',photos:'yes'}).err==='need_checks','all three checks must be answered');
ok(m.call({action:'b_audit_done',secret:sec,ref:t0.ref,by:'Irsan',role:'Danru',paper:'yes',photos:'no',items:'yes'}).err==='need_note','a No needs a note');
const nm=m.ctx.mails.length;
const d1=m.call({action:'b_audit_done',secret:sec,ref:t0.ref,by:'Irsan',role:'Danru',paper:'yes',photos:'no',items:'yes',note:'Plate in photo is not BK 104 AU'});
ok(d1.ok&&d1.inconsistency&&m.ctx.mails.length===nm+1&&/INCONSISTENCY/.test(m.ctx.mails[nm].subject),'an inconsistency is saved and the owner is emailed at once');
ok(m.call({action:'b_audit_done',secret:sec,ref:t0.ref,by:'Irsan',role:'Danru',paper:'yes',photos:'yes',items:'yes'}).err==='already_done','an audit cannot be done twice');
const other=L.list.find(x=>x.ref!==t0.ref&&x.releasedBy!=='Irsan');
ok(m.call({action:'b_audit_done',secret:sec,ref:other.ref,by:'Irsan',role:'Danru',paper:'yes',photos:'yes',items:'yes'}).ok,'a clean audit is saved');
const ag=m.call({action:'a_audit',pin:m.props.ADMIN_PIN_HASH?'482915':m.props.ADMIN_PIN,days:30});
ok(ag.ok&&ag.counts.Inconsistency===1&&ag.counts.Done===1&&ag.counts.Open===1,'Admin sees the audit counts: '+JSON.stringify(ag.counts));
P.rows.forEach(r=>{});const as=m.sheets.Audit.rows;as[as.length-1][m.ctx.AC['Assigned ms']]=Date.now()-20*3600000;
const od=m.ctx.auditOverdue();ok(od>=0,'overdue check runs ('+od+')');
P.rows.length;const an=m.call({action:'a_ana',pin:m.props.ADMIN_PIN_HASH?'482915':m.props.ADMIN_PIN,days:0});
ok(an.ok&&Array.isArray(an.rows)&&an.rows.length>0&&an.rows[0].length===16&&an.off===25200000&&an.audit&&typeof an.audit.open==='number','a_ana returns pass rows with timing, flags, items and audit counts ('+an.rows.length+' rows)');
ok(an.rows.some(r=>r[14].length>0&&r[14][0].length===3),'a_ana rows carry their items [name, qty, unit]');
ok(m.call({action:'a_ana',pin:'000000',days:0}).ok!==true,'a_ana needs the Admin PIN');
}
console.log(fails?'FAILED '+fails:'ALL PASSED');
