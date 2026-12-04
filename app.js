var VERSION='v1.41';
var PHV=['front','load'];
var EXV=['x1','x2','x3','x4'];
var ALLV=PHV.concat(EXV);
/* v1.25: 2 required photos + up to 4 optional extra photos; the tiles show the taken ones and one empty tile to add the next */
function visViews(){var a=PHV.slice(),added=false;EXV.forEach(function(v){if(D.photos[v])a.push(v);else if(!added&&D.photos.front&&D.photos.load){a.push(v);added=true;}});return a;}
function takenViews(ph){return ALLV.filter(function(v){return ph&&ph[v];});}
var HC='HAND CARRY';
function isHC(v){return String(v||'').toUpperCase()===HC;}
function vehTxt(v){return isHC(v)?tr('handShow'):v;}
function phl(v,hc){if(v.charAt(0)==='x')return tr('ph_x')+' '+v.slice(1);return tr((hc?'phh_':'ph_')+v);}
function vehVal(){return D.mode==='hand'?HC:D.vehicle.trim();}
var APP_URL='https://iggifernandes.github.io/EcoOils-Project-Material-Gate-Pass/';
var API_URL='https://script.google.com/macros/s/AKfycbxULvNJReaniGRTFWKY507I0AZD5YLP3mBBjAyFFA-7z4nI0-LPncZbPZTajS89Jp0Z/exec';
var lang='en';
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;}
(function(){var l=ls('gp_lang');if(l&&T[l])lang=l;else{var n=(navigator.language||'').toLowerCase();lang=/^id/.test(n)?'id':/^ms/.test(n)?'ms':'en';}})();
function tr(k){return (T[lang]&&T[lang][k])||T.en[k]||k;}
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function pad(n){return (n<10?'0':'')+n;}
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var SRVOFF=0;function nowMs(){return Date.now()+SRVOFF;}
function fmtDT(ms){var d=new Date(ms+7*3600000);return pad(d.getUTCDate())+' '+MON[d.getUTCMonth()]+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+' WIB';}
function fmtD(iso){var m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso));return m?(+m[3])+' '+MON[+m[2]-1]+' '+m[1]:String(iso||'');}
function stampTime(){var d=new Date(nowMs()+7*3600000);return pad(d.getUTCDate())+' '+MON[d.getUTCMonth()]+' '+d.getUTCFullYear()+'  '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds())+' WIB';}
function errText(c){var k='err_'+c;return (T[lang]&&T[lang][k])||T.en[k]||String(c||'');}
var ST={'Awaiting signatures':['stWait','wait','gWait'],'Pending release':['stPend','pend','gPend'],'Released':['stRel','rel','gRel'],'Rejected':['stRej','bad','gRej'],'Cancelled':['stCan','off','gCan'],'Expired':['stExp','off','gExp']};
function chip(st){var x=ST[st]||['stWait','wait','gWait'];return '<span class="chip '+x[1]+'">'+esc(tr(x[0]))+'</span>';}

/* ===== server ===== */
function api(body,ms){
  if(!API_URL)return Promise.reject(new Error('conf'));
  var ctl=window.AbortController?new AbortController():null,t=ctl?setTimeout(function(){ctl.abort();},ms||30000):null;
  return fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),redirect:'follow',signal:ctl?ctl.signal:undefined})
    .then(function(r){return r.json();}).then(function(j){if(t)clearTimeout(t);if(j&&j.now)SRVOFF=j.now-Date.now();return j;},function(e){if(t)clearTimeout(t);throw e;});
}

/* ===== state ===== */
var CFG={units:['Pcs','Units','Kgs','Ton','Liters','Meters','Sets','Rolls','Drums','Bags','Boxes','Pallets','Lots'],companies:['GSB','WEN','KKS','PBS','EcoOils (Project)','EcoOils (Operations)'],depts:['Project Eng','Discipline Eng','HSSE','Stores'],validHours:48,maxItems:15,siteLead:''};
var DG0={Project:['Project Management','Project Engineering','Discipline Engineering','Construction','Commissioning and Start-up','HSSE','Quality (QA/QC)','Planning and Cost Control','Document Control','Procurement and Contracts','Stores and Warehouse','Environmental','Fire and Emergency','Medical / Clinic','IT and Communications','Finance and Accounting','Admin and General Affairs','Government and Community Relations','HR','Security'],Operations:['Plant Operations','Process Engineering','Maintenance (Mechanical)','Maintenance (Electrical and Instrument)','Reliability and Inspection','Laboratory','Quality Control (Operations)','Utilities','HSSE (Operations)','Environmental','Fire and Emergency','Medical / Clinic','Stores and Warehouse (Operations)','Logistics and Dispatch','IT and Communications','Finance and Accounting','Admin and General Affairs','Government and Community Relations','HR','Security']};
try{var c0=JSON.parse(ls('gp_cfg')||'null');if(c0&&c0.companies)CFG=c0;}catch(e){}
function secOf(d){return /^Operations - /.test(d||'')?'Operations':(/^Project - /.test(d||'')?'Project':'');}
function apprCap(d){var s=secOf(d);return s==='Operations'?'(Operations HOF)':(s==='Project'?'(Project Site Lead)':'(EcoOils Site Lead)');}
function apprName(p){return secOf(p.dept)==='Operations'?(p.hofName||CFG.hofName||''):(p.siteLead||CFG.siteLead||'');}
function isOtherD(d){return d==='__other'||/^(Project|Operations) - Other: /.test(d||'');}
function otherOk(t){return /^[A-Za-z0-9 .,&()\/\-]{2,60}$/.test(String(t||'').trim());}
function fixDept(){if(!D||!D.dept)return;if(CFG.deptOther&&D.deptSec&&isOtherD(D.dept))return;var okv;if(oldBackend())okv=(CFG.depts||[]).indexOf(D.dept)>=0;else if(D.deptSec&&dgroups()[D.deptSec])okv=dgroups()[D.deptSec].some(function(c){return D.dept===D.deptSec+' - '+c;});else okv=(CFG.depts||[]).indexOf(D.dept)>=0;if(!okv)D.dept='';}
function oldBackend(){return !!(CFG.live&&!CFG.deptGroups);}
function dgroups(){var g=CFG.deptGroups;return g&&g.Project&&g.Operations?g:DG0;}
var MINE=[];try{MINE=JSON.parse(ls('gp_mine')||'[]');if(!Array.isArray(MINE))MINE=[];}catch(e){MINE=[];}
function saveMine(){ls('gp_mine',JSON.stringify(MINE.slice(0,60)));}
var SUM={};var CUR=null;var PASS=null;var LAST=null;
var D=newDraft();
function icDigits(){return String(D.icNo||'').replace(/[\s.\-]/g,'');}
var REASONS={A:['rA1','rA2','rA3','rA4','rA5','rA6'],B:['rB1','rB2','rB3','rB4','rB5','rB6','rB7']};
/* The printed form is in English, so the stored reason is the English text whatever language the screen is in. */
function purposeFull0(){var d=String(D.purposeText||'').trim();if(!D.reason||D.reason==='rOther')return d;var r=T.en[D.reason]||'';return d?r+' - '+d:r;}
function purposeFull(){var p=purposeFull0();if(isCourier())p+=' | Vendor: '+String(D.vendor||'').trim()+(String(D.vref||'').trim()?' | Ref: '+String(D.vref).trim():'');return p;}
function icNeed(){return D.icType==='KTP'?16:D.icType==='SIM'?12:0;}
/* the number box takes exactly as many digits as the document: SIM 12, KTP 16 (digits only) */
function icApply(){
  var el=$('fIcNo');if(!el)return;var n=icNeed();
  D.icNo=String(D.icNo||'').replace(/\D/g,'').slice(0,n||16);
  /* no maxlength attribute: it would count the spaces of a pasted '1271 0123 4567'; the digits are cut here instead */el.disabled=!n;el.placeholder=n?n+' digits':'';if(el.value!==D.icNo)el.value=D.icNo;
  var c=$('icCnt');if(c)c.textContent=icCntText();
}
function icCntText(){var n=icNeed(),d=String(D.icNo||'').replace(/\D/g,'').length;return n?(tr('icDigits').replace('{n}',d).replace('{m}',n)):tr('icPickFirst');}
/* v1.24: phone = country code (flag, default Indonesia +62) + local number; D.icPhone keeps the full text '+62 812 3456 7890' */
var CCS=[['\uD83C\uDDEE\uD83C\uDDE9','Indonesia','+62'],['\uD83C\uDDF2\uD83C\uDDFE','Malaysia','+60'],['\uD83C\uDDF8\uD83C\uDDEC','Singapore','+65'],['\uD83C\uDDEE\uD83C\uDDF3','India','+91'],['\uD83C\uDDF5\uD83C\uDDF0','Pakistan','+92'],['\uD83C\uDDE7\uD83C\uDDE9','Bangladesh','+880'],['\uD83C\uDDF1\uD83C\uDDF0','Sri Lanka','+94'],['\uD83C\uDDF3\uD83C\uDDF5','Nepal','+977'],['\uD83C\uDDF5\uD83C\uDDED','Philippines','+63']];
function phSplit(){var t=String(D.icPhone||'').trim(),cc=D.icCc||'+62',loc=t;if(t.charAt(0)==='+'){var best='';CCS.forEach(function(c){if(t.indexOf(c[2])===0&&c[2].length>best.length)best=c[2];});if(best){cc=best;loc=t.slice(best.length).trim();}}return {cc:cc,loc:loc};}
function phSet(cc,loc){D.icCc=cc;var l=String(loc||'').replace(/[^0-9 \-]/g,'').replace(/^[\s0\-]+/,'').trim();D.icPhone=l?cc+' '+l:'';}
function icPhoneOk(){var t=String(D.icPhone||'').trim(),d=t.replace(/\D/g,'');return /^\+?[0-9][0-9 \-]{6,18}$/.test(t)&&d.length>=8&&d.length<=15;}
var COURIERS=['JNE','J&T','SiCepat','Pos Indonesia','TIKI','Anteraja','Ninja Xpress'];
function isCourier(){return D.who==='courier'&&!!CFG.courier;}
function coName(){return String(D.cCo==='__other'?D.cOther:D.cCo||'').trim();}
function coOk(){return /^[A-Za-z0-9 .&\-\/()]{2,40}$/.test(coName())&&!/ AWB /i.test(' '+coName()+' ');}
function awbOk(){var x=String(D.awb||'').trim();return !x||/^[A-Za-z0-9\-]{4,30}$/.test(x);}
function ecoNameOk(){return /^[A-Za-z][A-Za-z .'\-]{1,59}$/.test(String(D.ecoName||'').trim());}
function ecoDigits(){return String(D.ecoId||'').replace(/[\s.\-]/g,'');}
function ecoIdOk(){return (D.ecoIdType==='KTP'||D.ecoIdType==='SIM')&&/^\d+$/.test(ecoDigits())&&ecoDigits().length===(D.ecoIdType==='KTP'?16:12);}
function courierParts(s){var m=/^COURIER (.*?)(?: AWB (\S+))?(?: \| REP (.*) \(((?:KTP|SIM) \d+)\))?$/.exec(String(s||''));return m?{co:m[1],awb:m[2]||'',rep:m[3]||'',rid:m[4]||''}:null;}
function icFull(){if(isCourier())return 'COURIER '+coName()+(String(D.awb||'').trim()?' AWB '+String(D.awb).trim():'')+' | REP '+String(D.ecoName).trim()+' ('+D.ecoIdType+' '+ecoDigits()+')';var d=icDigits();return (D.icType||'')+' '+d;}
function newDraft(){return {ecoName:'',ecoIdType:'',ecoId:'',who:'person',cCo:'',cOther:'',awb:'',vendor:'',vref:'',mode:'',purpose:'',company:'',companyOther:'',vehicle:'',carrier:'',icType:'',icNo:'',icPhone:'',purposeText:'',reason:'',deptSec:'',dept:'',icRep:'',icPos:'',items:[{item:'',qty:'',unit:''}],photos:{},cid:Date.now().toString(36)+Math.random().toString(36).slice(2,10),step:1};}
function saveDraft(){var o={};Object.keys(D).forEach(function(k){if(k!=='photos')o[k]=D[k];});ls('gp_draft',JSON.stringify(o));}
try{var d0=JSON.parse(ls('gp_draft')||'null');if(d0&&d0.items){D=Object.assign(newDraft(),d0);D.photos={};D.hash={};}}catch(e){}

/* ===== views ===== */
var VIEWS=['vHome','vNew','vDone','vPass','vFind','vVerify','vAdmin','vGuide'];
/* v1.16: the Back button always sits at the top of the screen, so nobody has to scroll down to leave */
function topBack(sec){var b=sec.querySelector('button[id$="Back"],button#adList');if(b&&sec.firstElementChild!==b){b.classList.add('topback');sec.insertBefore(b,sec.firstChild);}}
(function(){VIEWS.forEach(function(v){var s=$(v);if(!s||!window.MutationObserver)return;new MutationObserver(function(){topBack(s);}).observe(s,{childList:true});});})();
function show(id){VIEWS.forEach(function(v){$(v).classList.toggle('hidden',v!==id);});window.scrollTo(0,0);}
function h1(t){return '<h1>'+esc(t)+'</h1>';}
function applyLang(){
  document.documentElement.lang=lang;['EN','ID','MS'].forEach(function(l){$('l'+l).classList.toggle('on',lang===l.toLowerCase());});
  $('ver').textContent=VERSION;$('banner').innerHTML=API_URL?'':'<div class="banner">'+esc(tr('notConf'))+'</div>';
  rerender();
}
function setLang(l){lang=l;ls('gp_lang',l);applyLang();}
function rerender(){
  if(!$('vHome').classList.contains('hidden'))homeDraw();
  else if(!$('vNew').classList.contains('hidden'))newDraw(true);
  else if(!$('vDone').classList.contains('hidden'))doneDraw();
  else if(!$('vPass').classList.contains('hidden'))passDraw();
  else if(!$('vFind').classList.contains('hidden'))findDraw();
  else if(!$('vVerify').classList.contains('hidden'))verifyDraw();
  else if(!$('vAdmin').classList.contains('hidden'))adminDraw();
  else if(!$('vGuide').classList.contains('hidden'))guideDraw();
}
['EN','ID','MS'].forEach(function(l){$('l'+l).addEventListener('click',function(){setLang(l.toLowerCase());});});

/* ===== guide: the process with do and don't, in the chosen language ===== */
function trl(k){return (T[lang]&&T[lang][k])||T.en[k]||[];}
function guideOpen(){show('vGuide');guideDraw();}
function guideDraw(){
  var h=h1(tr('guideTitle'))+'<p class="note">'+esc(tr('guideIntro'))+'</p><h2>'+esc(tr('gdStepsH'))+'</h2><div class="card">';
  trl('gdSteps').forEach(function(s,i){h+='<div class="gstep"><i>'+(i+1)+'</i><div><b>'+esc(s[0])+'</b><span>'+esc(s[1])+'</span></div></div>';});
  h+='</div><div class="card"><h2 style="margin:0">'+esc(tr('gdHandH'))+'</h2><p class="note">'+esc(tr('gdHandIntro'))+'</p><ol class="gl gn">'+trl('gdHand').map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ol></div><div class="card gdo"><h2 style="margin:0">'+esc(tr('gdDoH'))+'</h2><ul class="gl">'+trl('gdDo').map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  h+='<div class="card gdn"><h2 style="margin:0">'+esc(tr('gdDontH'))+'</h2><ul class="gl">'+trl('gdDont').map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  h+='<div class="banner" style="margin-top:12px">'+esc(tr('gdKey'))+'</div><button class="btn" id="gdBack" type="button">'+esc(tr('back'))+'</button>';
  $('vGuide').innerHTML=h;
}
$('vGuide').addEventListener('click',function(e){var t=e.target.closest('button');if(t&&t.id==='gdBack')homeOpen();});

/* ===== home ===== */
function homeOpen(){show('vHome');homeDraw();homeLoad();}
function homeDraw(){
  var h='<button class="btn" id="hNew" type="button">+ '+esc(tr('newPass'))+'</button>'+h1(tr('title'));
  h+='<div class="card"><b>'+esc(tr('how'))+'</b><ol style="margin:8px 0 0;padding-left:20px"><li>'+esc(tr('how1'))+'</li><li>'+esc(tr('how2'))+'</li><li>'+esc(tr('how3'))+'</li><li>'+esc(tr('how4'))+'</li></ol></div><button class="btn ghost" id="hGuide" type="button">'+esc(tr('guide'))+'</button><button class="btn" id="hFam" type="button">'+esc(tr('fam'))+'</button>';
  h+='<h2>'+esc(tr('mine'))+'</h2>';
  if(!MINE.length)h+='<p class="note">'+esc(tr('noneMine'))+'</p>';
  MINE.slice(0,30).forEach(function(m){var s=SUM[m.ref];h+='<button class="pas" type="button" data-open="'+esc(m.ref)+'"><span><b>'+esc(m.ref)+'</b><small>'+esc((m.company||'')+' · '+vehTxt(m.vehicle||''))+'</small></span>'+(s&&!s.gone?chip(s.status):'')+'</button>';});
  h+='<div class="links"><button id="hRefresh" type="button">'+esc(tr('refresh'))+'</button> · <button id="hFind" type="button">'+esc(tr('find'))+'</button> · <button id="hAdmin" type="button">'+esc(tr('admin'))+'</button></div>';
  $('vHome').innerHTML=h;
}
function homeLoad(){
  if(!API_URL)return;
  api({action:'config'}).then(function(r){if(r&&r.ok){CFG={units:(r.units&&r.units.length?r.units:CFG.units),companies:r.companies,depts:r.depts,deptGroups:r.deptGroups,validHours:r.validHours,maxItems:r.maxItems||15,siteLead:r.siteLead||'',hofName:r.hofName||'',live:true,courier:!!r.courier,deptOther:!!r.deptOther,ver:r.version||''};try{var ed=document.querySelector('.eh-d');if(ed&&r.version&&!/server/.test(ed.textContent))ed.textContent+=' · server '+r.version;}catch(e){}ls('gp_cfg',JSON.stringify(CFG));}},function(){});
  if(!MINE.length)return;
  api({action:'mine',list:MINE.slice(0,40).map(function(m){return {ref:m.ref,token:m.token};})}).then(function(r){
    if(!r||!r.ok)return;r.list.forEach(function(s){SUM[s.ref]=s;});if(!$('vHome').classList.contains('hidden'))homeDraw();
  },function(){});
}
$('vHome').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.id==='hNew'){newOpen();}
  else if(t.id==='hRefresh'){homeLoad();}
  else if(t.id==='hFind'){findOpen();}
  else if(t.id==='hGuide'){guideOpen();}
  else if(t.id==='hFam'){location.href='familiarisation.html';}
  else if(t.id==='hAdmin'){adminOpen();}
  else if(t.getAttribute('data-open')){passOpen(t.getAttribute('data-open'));}
});

/* ===== new pass wizard ===== */
function newOpen(){if(D.done){D=newDraft();}if(!D.mode&&D.vehicle)D.mode='vehicle';D.step=D.step||1;if(D.step===2)D.step=1;show('vNew');newDraw();}
function mopt(sel,k,b,txt){return '<button type="button" class="opt'+(sel?' sel':'')+'" data-mode="'+k+'"><b>'+esc(b)+'</b><span>'+esc(txt)+'</span></button>';}
function opt(sel,k,b,txt){return '<button type="button" class="opt'+(sel?' sel':'')+'" data-purpose="'+k+'"><b>'+b+'</b><span>'+esc(txt)+'</span></button>';}
function itemsHtml(){var h='';
    D.items.forEach(function(it,i){
      h+='<div class="irow"><label style="margin-top:0">'+(i+1)+'. '+esc(tr('itemName'))+'</label><input data-i="'+i+'" data-k="item" maxlength="80" value="'+esc(it.item)+'" autocomplete="off"><div class="row3"><div><label style="margin-top:0">'+esc(tr('qty'))+'</label><input data-i="'+i+'" data-k="qty" inputmode="decimal" maxlength="8" value="'+esc(it.qty)+'"></div><div><label style="margin-top:0">'+esc(tr('unit'))+'</label><select data-i="'+i+'" data-k="unit"><option value="">'+esc(tr('unitPick'))+'</option>'+CFG.units.map(function(u){return '<option value="'+esc(u)+'"'+(it.unit===u?' selected':'')+'>'+esc(u)+'</option>';}).join('')+'</select></div></div>'+(D.items.length>1?'<button class="btn danger sm" type="button" data-rm="'+i+'">'+esc(tr('remove'))+'</button>':'')+'</div>';
    });
    h+=D.items.length<CFG.maxItems?'<button class="btn ghost" id="addItem" type="button">+ '+esc(tr('addItem'))+'</button>':'<div class="note">'+esc(tr('itemsMax'))+'</div>';
  return h;}
function newDraw(keep){
  fixDept();
  var st=D.step,sc=window.pageYOffset,h='';
  h+=h1(tr('newPass'));
  var dsp=st<=2?1:st-1;
  h+='<div class="steps">'+[1,2,3].map(function(i){return '<i class="'+(i<=dsp?'on':'')+'"></i>';}).join('')+'</div><div class="stepl">'+esc(tr('stepOf').replace('{a}',dsp).replace('{b}',3))+' · '+esc(tr('s'+st))+'</div>';
  if(st===1){
    h+='<p class="note">'+esc(tr('allReq'))+'</p>';
    h+='<label>'+esc(tr('purposeLbl'))+'</label>'+opt(D.purpose==='A','A','A.',tr('purA'))+opt(D.purpose==='B','B','B.',tr('purB'));
    h+='<div class="toSec">'+esc(tr('toSec'))+'</div>';
    if(CFG.courier)h+='<label>'+esc(tr('who'))+'</label>'+mopt(!isCourier(),'who:person',tr('whoPerson'),'')+mopt(isCourier(),'who:courier',tr('whoCourier'),'');
    h+='<label for="fCarrier">'+esc(tr('allowMr'))+'</label><input id="fCarrier" data-f="carrier" maxlength="60" autocomplete="off" value="'+esc(D.carrier)+'">';
    if(isCourier()){h+='<p class="note">'+esc(tr('noIdNote'))+'</p><label for="fCCo">'+esc(tr('cCo'))+'</label><select id="fCCo" data-f="cCo"><option value="">'+esc(tr('cCoPick'))+'</option>'+COURIERS.map(function(c){return '<option value="'+esc(c)+'"'+(D.cCo===c?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'<option value="__other"'+(D.cCo==='__other'?' selected':'')+'>'+esc(tr('other'))+'</option></select>';
      if(D.cCo==='__other')h+='<input id="fCOther" data-f="cOther" maxlength="40" autocomplete="off" placeholder="'+esc(tr('cOtherL'))+'" value="'+esc(D.cOther||'')+'">';
      h+='<label for="fAwb">'+esc(tr('awbL'))+'</label><input id="fAwb" data-f="awb" maxlength="30" autocomplete="off" value="'+esc(D.awb||'')+'"><label for="fVendor">'+esc(tr('vendorL'))+'</label><input id="fVendor" data-f="vendor" maxlength="60" autocomplete="off" value="'+esc(D.vendor||'')+'"><label for="fVref">'+esc(tr('vrefL'))+'</label><input id="fVref" data-f="vref" maxlength="40" autocomplete="off" value="'+esc(D.vref||'')+'">';}else{
    h+='<label for="fIcType">'+esc(tr('icType'))+'</label><select id="fIcType" data-f="icType"><option value="">'+esc(tr('icTypePick'))+'</option><option value="KTP"'+(D.icType==='KTP'?' selected':'')+'>'+esc(tr('icTypeKTP'))+'</option><option value="SIM"'+(D.icType==='SIM'?' selected':'')+'>'+esc(tr('icTypeSIM'))+'</option></select>';
    h+='<label for="fIcNo">'+esc(tr('icNo'))+'</label><input id="fIcNo" data-f="icNo" inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+(icNeed()?'':' disabled')+' placeholder="'+(icNeed()?icNeed()+' digits':'')+'" value="'+esc(D.icNo)+'"><div class="note">'+esc(tr('icHelp'))+'</div><div class="note" id="icCnt">'+esc(icCntText())+'</div>';
    }
    h+='<label for="fCompany">'+esc(tr('company'))+'</label><select id="fCompany" data-f="company"><option value="">'+esc(tr('companyPick'))+'</option>'+CFG.companies.map(function(c){return '<option value="'+esc(c)+'"'+(D.company===c?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'<option value="__other"'+(D.company==='__other'?' selected':'')+'>'+esc(tr('other'))+'</option></select>';
    if(D.company==='__other')h+='<label for="fCompanyOther">'+esc(tr('companyOther'))+'</label><input id="fCompanyOther" data-f="companyOther" maxlength="60" value="'+esc(D.companyOther)+'">';
    h+='<label>'+esc(tr('transport'))+'</label>'+mopt(D.mode==='vehicle','vehicle',tr('tVeh'),tr('tVehSub'))+mopt(D.mode==='hand','hand',tr('tHand'),tr('tHandSub'));
    if(D.mode==='hand')h+='<div class="note">'+esc(tr('handNote'))+'</div>';
    else if(D.mode==='vehicle')h+='<label for="fVehicle">'+esc(tr('vehicle'))+'</label><input id="fVehicle" data-f="vehicle" maxlength="20" autocapitalize="characters" autocomplete="off" value="'+esc(D.vehicle)+'"><div class="note">'+esc(tr('vehicleHelp'))+'</div>';
    h+='<label for="fReason">'+esc(tr('reasonLbl'))+'</label>';
    if(!D.purpose)h+='<div class="note">'+esc(tr('purposeFirst'))+'</div>';
    else h+='<select id="fReason" data-f="reason"><option value="">'+esc(tr('reasonPick'))+'</option>'+REASONS[D.purpose].map(function(k){return '<option value="'+k+'"'+(D.reason===k?' selected':'')+'>'+esc(tr(k))+'</option>';}).join('')+'<option value="rOther"'+(D.reason==='rOther'?' selected':'')+'>'+esc(tr('rOther'))+'</option></select>';
    h+='<label for="fPT">'+esc(D.reason==='rOther'?tr('reasonDescribe'):tr('reasonDetails'))+'</label><textarea id="fPT" data-f="purposeText" maxlength="260">'+esc(D.purposeText)+'</textarea>';
    h+='<h2>'+esc(tr('itemsH'))+'</h2>'+itemsHtml();
    h+='<div class="blk"><label>'+esc(tr('carriedBy'))+'</label><div class="auto"><b id="cbName">'+esc(D.carrier.trim()||'-')+'</b><small>'+esc(tr('carriedCap'))+'</small></div></div>';
    h+='<div class="blk"><label>'+esc(tr('checkedBy'))+'</label><p class="note">'+esc(tr('checkedCap'))+'</p></div>';
    h+='<label for="fRep">'+esc(tr('icRepN'))+'</label><input id="fRep" data-f="icRep" maxlength="60" autocomplete="off" value="'+esc(D.icRep)+'">';
    h+='<label for="fPos">'+esc(tr('icPos'))+'</label><input id="fPos" data-f="icPos" maxlength="40" autocomplete="off" value="'+esc(D.icPos)+'">';
    h+='<label for="fPhone">'+esc(tr('icPhone'))+'</label><div class="phrow"><select id="fCc" data-f="icCc" aria-label="'+esc(tr('countryCode'))+'">'+CCS.map(function(c){return '<option value="'+c[2]+'"'+(phSplit().cc===c[2]?' selected':'')+'>'+c[0]+' '+c[2]+' '+esc(c[1])+'</option>';}).join('')+'</select><input id="fPhone" data-pl="1" type="tel" inputmode="tel" maxlength="16" autocomplete="off" placeholder="812 3456 7890" value="'+esc(phSplit().loc)+'"></div>';
    h+='<div class="blk"></div>';
    if(oldBackend()){h+='<label for="fDept">'+esc(tr('ecoRep'))+'</label><p class="note">'+esc(tr('oldServer'))+'</p><select id="fDept" data-f="dept"><option value="">'+esc(tr('deptPick'))+'</option>'+(CFG.depts||[]).map(function(c){return '<option value="'+esc(c)+'"'+(D.dept===c?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select>';}else{
    h+='<label>'+esc(tr('ecoRep'))+'</label>'+mopt(D.deptSec==='Project','sec:Project',tr('secProject'),'')+mopt(D.deptSec==='Operations','sec:Operations',tr('secOps'),'');
    if(D.deptSec){h+='<label for="fDept">'+esc(tr('dept'))+'</label><select id="fDept" data-f="dept"><option value="">'+esc(tr('deptPick'))+'</option>'+dgroups()[D.deptSec].map(function(c){var v=D.deptSec+' - '+c;return '<option value="'+esc(v)+'"'+(D.dept===v?' selected':'')+'>'+esc(c)+'</option>';}).join('')+(CFG.deptOther?'<option value="__other"'+(isOtherD(D.dept)?' selected':'')+'>'+esc(tr('deptOtherOpt'))+'</option>':'')+'</select>'+(CFG.deptOther&&isOtherD(D.dept)?'<label for="fDeptTxt">'+esc(tr('deptOtherL'))+'</label><input id="fDeptTxt" data-f="deptTxt" maxlength="60" autocomplete="off" value="'+esc(D.deptTxt||'')+'">':'');}
    h+='<p class="note">'+esc(tr('ecoRepCap'))+'</p>';
    if(isCourier())h+='<p class="note"><b>'+esc(tr('ecoOwn'))+'</b></p><label for="fEcoName">'+esc(tr('ecoNameL'))+'</label><input id="fEcoName" data-f="ecoName" maxlength="60" autocomplete="off" value="'+esc(D.ecoName||'')+'"><label for="fEcoIdType">'+esc(tr('icType'))+' ('+esc(tr('ecoIdL'))+')</label><select id="fEcoIdType" data-f="ecoIdType"><option value="">'+esc(tr('icTypePick'))+'</option><option value="KTP"'+(D.ecoIdType==='KTP'?' selected':'')+'>'+esc(tr('icTypeKTP'))+'</option><option value="SIM"'+(D.ecoIdType==='SIM'?' selected':'')+'>'+esc(tr('icTypeSIM'))+'</option></select><label for="fEcoId">'+esc(tr('ecoIdL'))+'</label><input id="fEcoId" data-f="ecoId" inputmode="numeric" maxlength="24" autocomplete="off" value="'+esc(D.ecoId||'')+'">';
    h+='<div class="blk"><label>'+esc(tr('apprBy'))+'</label><div class="auto"><b>'+esc(D.deptSec==='Operations'?tr('apOps'):(D.deptSec==='Project'?tr('apProj'):'-'))+'</b><small>'+esc(tr('apprHint'))+'</small></div></div>';
    }
  }else if(st===3){
    h+='<p class="note">'+esc(tr(D.mode==='hand'?'photoHelpH':'photoHelp'))+'</p><div class="tiles">';
    visViews().forEach(function(v){h+=tileHtml(v);});h+='</div>'+tilesZoomBar();if(D.photos.front&&D.photos.load)h+='<p class="note">'+esc(tr('extraHelp'))+'</p>';h+='<div>';
    h+='</div>';
  }else{
    var co=D.company==='__other'?D.companyOther:D.company;
    h+='<p class="note">'+esc(tr('reviewHelp'))+'</p>'+(isCourier()?'':'<p class="note"><b>'+esc(tr('icCheck'))+'</b></p>')+'<div class="card"><div class="kv"><span>'+esc(tr('purposeShort'))+'</span><span>'+esc(D.purpose+'. '+(D.purpose==='A'?tr('purA'):tr('purB')))+'</span><span>'+esc(tr('compShort'))+'</span><span>'+esc(co)+'</span><span>'+esc(tr('vehShort'))+'</span><span>'+esc(D.vehicle.toUpperCase())+'</span><span>'+esc(tr('driver'))+'</span><span>'+esc(D.carrier)+' ('+esc(icFull())+')</span><span>'+esc(tr('ecoDept'))+'</span><span>'+esc(D.dept+(isCourier()?' - '+D.ecoName.trim()+', '+D.ecoIdType+' '+ecoDigits():''))+'</span><span>'+esc(tr('icRepShort'))+'</span><span>'+esc(D.icRep+(D.icPos?', '+D.icPos:'')+(D.icPhone?', '+D.icPhone:''))+'</span><span>'+esc(tr('purposeText'))+'</span><span>'+esc(purposeFull())+'</span></div>';
    h+='<table class="it"><tr><th>#</th><th>'+esc(tr('itemName'))+'</th><th>'+esc(tr('qty'))+'</th><th>'+esc(tr('unit'))+'</th></tr>'+validItems().map(function(it,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(it.item)+'</td><td>'+esc(it.qty)+'</td><td>'+esc(it.unit)+'</td></tr>';}).join('')+'</table>';
    h+='<div class="row2" style="margin-top:10px">'+takenViews(D.photos).map(function(v){return '<div class="pv"><small class="note">'+esc(phl(v,D.mode==='hand'))+'</small><img alt="" data-zoom="data:image/jpeg;base64,'+D.photos[v]+'" src="data:image/jpeg;base64,'+D.photos[v]+'"></div>';}).join('')+'</div></div>';
  }
  h+='<div class="err" id="nErr"></div>';
  if(st<4)h+='<button class="btn" id="nNext" type="button">'+esc(tr('next'))+'</button>';else h+='<button class="btn amber" id="nSubmit" type="button">'+esc(tr('submit'))+'</button>';
  h+='<button class="btn ghost" id="nBack" type="button">'+esc(st>1?tr('back'):tr('close'))+'</button>';
  $('vNew').innerHTML=h;
  if(keep)window.scrollTo(0,sc);
}
function tileHtml(v){var p=D.photos[v];return '<label class="tile'+(p?' on':' ph')+'" style="margin:0" data-tile="'+v+'">'+(p?'<img alt="" src="data:image/jpeg;base64,'+p+'"><span class="ck">&#10003;</span>':'')+'<span>'+esc(v.charAt(0)==='x'&&!p?tr('addPhoto'):phl(v,D.mode==='hand'))+'</span><small>'+esc(p?tr('retake'):tr('take'))+'</small><input type="file" accept="image/*" capture="environment" data-view="'+v+'"></label>';}
function tilesZoomBar(){return '<div class="row2" style="margin-top:6px">'+visViews().map(function(v){return D.photos[v]?'<div><button class="btn ghost sm" type="button" data-zv="'+v+'">&#128269; '+esc(tr('zoom'))+'</button>'+(v.charAt(0)==='x'?' <button class="btn danger sm" type="button" data-xrm="'+v+'">'+esc(tr('rmPhoto'))+'</button>':'')+'</div>':'<span></span>';}).join('')+'</div>';}
function validItems(){return D.items.filter(function(it){return String(it.item).trim().length>=2&&Number(String(it.qty).replace(',','.'))>0&&CFG.units.indexOf(String(it.unit||''))>=0;}).map(function(it){return {item:String(it.item).trim(),qty:Number(String(it.qty).replace(',','.')),unit:String(it.unit||'').trim()};});}
function nerr(k,field){var e=$('nErr');if(e)e.textContent=tr(k);if(field){var f=document.querySelector(field);if(f){f.classList.add('bad');try{f.scrollIntoView({block:'center'});}catch(x){}}}}
function stepOk(){
  fixDept();
  var s=D.step,co=D.company==='__other'?D.companyOther:D.company;
  if(s===1){
    if(D.purpose!=='A'&&D.purpose!=='B'){nerr('f_purpose');return false;}
    if(D.carrier.trim().length<2){nerr('f_carrier','#fCarrier');return false;}
    if(isCourier()){
      if(!D.cCo){nerr('f_cCo','#fCCo');return false;}
      if(!coOk()){nerr('f_cCo',D.cCo==='__other'?'#fCOther':'#fCCo');return false;}
      if(!awbOk()){nerr('f_awb','#fAwb');return false;}
      if(String(D.vendor||'').trim().length<2){nerr('f_vendor','#fVendor');return false;}
    }else{
      if(!D.icType){nerr('f_icType','#fIcType');return false;}
      if(!D.icNo.trim()){nerr('f_icNo','#fIcNo');return false;}
      if(!/^\d+$/.test(icDigits())||icDigits().length!==(D.icType==='KTP'?16:12)){nerr(D.icType==='KTP'?'f_icKTP':'f_icSIM','#fIcNo');return false;}
    }
    if(!co||String(co).trim().length<2){nerr('f_company',D.company==='__other'?'#fCompanyOther':'#fCompany');return false;}
    if(D.mode!=='vehicle'&&D.mode!=='hand'){nerr('f_mode');return false;}
    if(D.mode==='vehicle'&&D.vehicle.trim().length<2){nerr('f_vehicle','#fVehicle');return false;}
    if(!D.reason){nerr('f_reason','#fReason');return false;}
    if(D.purposeText.trim().length<3){nerr('f_reasonOther','#fPT');return false;}
    var nu=D.items.some(function(it){return String(it.item).trim().length>=2&&Number(String(it.qty).replace(',','.'))>0&&CFG.units.indexOf(String(it.unit||''))<0;});
    if(nu){nerr('f_unit');return false;}
    if(!validItems().length){nerr('f_items');return false;}
    if(D.icRep.trim().length<2){nerr('f_icRep','#fRep');return false;}
    if(D.icPos.trim().length<2){nerr('f_icPos','#fPos');return false;}
    if(!icPhoneOk()){nerr('f_icPhone','#fPhone');return false;}
    if(!oldBackend()&&!D.deptSec){nerr('f_sec','#nNext');return false;}
    if(!D.dept){nerr('f_dept','#fDept');return false;}
    if(isOtherD(D.dept)&&!otherOk(D.deptTxt)){nerr('f_deptOther','#fDeptTxt');return false;}
    if(isCourier()&&!ecoNameOk()){nerr('f_ecoName','#fEcoName');return false;}
    if(isCourier()&&!D.ecoIdType){nerr('f_ecoIdType','#fEcoIdType');return false;}
    if(isCourier()&&!ecoIdOk()){nerr('f_ecoId','#fEcoId');return false;}
  }
  else if(s===3){if(!PHV.every(function(v){return D.photos[v];})){nerr('f_photos');return false;}}
  return true;
}
$('vNew').addEventListener('change',function(e){if(e.target.id==='fIcType'){D.icType=e.target.value;icApply();saveDraft();}});
$('vNew').addEventListener('input',function(e){
  var t=e.target,f=t.getAttribute('data-f'),i=t.getAttribute('data-i');
  if(t.getAttribute('data-pl')){t.classList.remove('bad');if(String(t.value).trim().charAt(0)==='+'){D.icPhone=String(t.value).replace(/[^0-9+ \-]/g,'').trim();var sp=phSplit();D.icCc=sp.cc;var ccEl=$('fCc');if(ccEl)ccEl.value=sp.cc;t.value=sp.loc;}else phSet(phSplit().cc,t.value);saveDraft();return;}
  if(f){D[f]=t.value;t.classList.remove('bad');if(f==='carrier'){var cb=$('cbName');if(cb)cb.textContent=t.value.trim()||'-';}if(f==='icNo'||f==='icType')icApply();if(f==='deptTxt')D.dept=String(D.deptTxt||'').trim()?D.deptSec+' - Other: '+String(D.deptTxt).trim():'__other';saveDraft();}
  else if(i!==null){D.items[+i][t.getAttribute('data-k')]=t.value;saveDraft();}
});
$('vNew').addEventListener('change',function(e){
  var t=e.target,f=t.getAttribute('data-f');
  if(f==='icCc'){phSet(t.value,phSplit().loc);saveDraft();return;}
  if(f==='dept'){saveDraft();newDraw(true);}
  if(f==='company'){D.company=t.value;saveDraft();newDraw(true);}
  if(f==='reason'){D.reason=t.value;saveDraft();newDraw(true);}
  if(f==='icType'){D.icType=t.value;saveDraft();newDraw(true);}
  if(f==='cCo'){D.cCo=t.value;saveDraft();newDraw(true);}
  if(t.getAttribute('data-view')){
    var f0=t.files&&t.files[0],v=t.getAttribute('data-view');if(!f0)return;
    var co=D.company==='__other'?D.companyOther:D.company;
    Promise.all([shrink(f0,[stampTime(),phl(v,D.mode==='hand')+' | '+(D.mode==='hand'?HC:(D.vehicle||'').toUpperCase())+' | '+co],1100,0.6,true),fileHash(f0)]).then(function(rs){var p=rs[0],hh=rs[1];D.hash=D.hash||{};if(ALLV.some(function(o){return o!==v&&D.photos[o]&&D.hash[o]&&hDist(hh,D.hash[o])<=6;})){var er1=$('nErr');if(er1)er1.textContent=tr('err_same_photo');return;}var fin=function(){D.hash[v]=hh;D.photos[v]=p;newDraw(true);};if(D.mode==='vehicle'&&v==='front')cfmFront(p,fin);else fin();},function(why){var er=$('nErr');if(er)er.textContent=why==='portrait'?tr('err_portrait'):tr('err_bad_photo');});
  }
});
$('vNew').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.getAttribute('data-xrm')){var xv=t.getAttribute('data-xrm');delete D.photos[xv];if(D.hash)delete D.hash[xv];newDraw(true);return;}
  if(t.getAttribute('data-zv')){var pz=D.photos[t.getAttribute('data-zv')];if(pz)zoomOpen('data:image/jpeg;base64,'+pz);return;}
  if((t.getAttribute('data-mode')||'').indexOf('who:')===0){D.who=t.getAttribute('data-mode').slice(4);saveDraft();newDraw(true);return;}
  if((t.getAttribute('data-mode')||'').indexOf('sec:')===0){var ns=t.getAttribute('data-mode').slice(4);if(ns!==D.deptSec){D.deptSec=ns;D.dept='';}saveDraft();newDraw(true);return;}
  if(t.getAttribute('data-mode')){var nm=t.getAttribute('data-mode');if(nm!==D.mode){D.mode=nm;D.photos={};D.hash={};}saveDraft();newDraw(true);return;}
  if(t.getAttribute('data-purpose')){var np=t.getAttribute('data-purpose');if(np!==D.purpose&&D.reason!=='rOther')D.reason='';D.purpose=np;saveDraft();newDraw(true);}
  else if(t.getAttribute('data-rm')!==null){D.items.splice(+t.getAttribute('data-rm'),1);saveDraft();newDraw(true);}
  else if(t.id==='addItem'){D.items.push({item:'',qty:'',unit:''});saveDraft();newDraw(true);}
  else if(t.id==='nNext'){if(stepOk()){D.step=D.step===1?3:D.step+1;saveDraft();newDraw();window.scrollTo(0,0);}}
  else if(t.id==='nBack'){if(D.step>1){D.step=D.step===3?1:D.step-1;saveDraft();newDraw();window.scrollTo(0,0);}else homeOpen();}
  else if(t.id==='nSubmit'){submit();}
});
/* v1.22: a tiny picture fingerprint (64 bits) of the raw photo, taken before the time stamp, so the same picture cannot be used for both photos */
var SHH='';
/* v1.23: the front-of-vehicle photo must be confirmed (with a disclaimer) before it is accepted */
function cfmFront(p,ok){
  var o=document.createElement('div');o.id='cfm';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
  o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  o.innerHTML='<div style="background:#fff;border-radius:12px;max-width:460px;width:100%;padding:18px"><h2 style="margin:0 0 10px">'+esc(tr('cfmTitle'))+'</h2><img alt="" src="data:image/jpeg;base64,'+p+'" style="width:100%;border-radius:8px;display:block"><p style="margin:12px 0"><b>'+esc(tr('cfmText'))+'</b></p><div class="note" style="background:var(--ban);border:1px solid var(--amber);border-radius:8px;padding:10px;margin-bottom:12px">'+esc(tr('cfmWarn'))+'</div><button class="btn" id="cfmYes" type="button">'+esc(tr('cfmYes'))+'</button><button class="btn ghost" id="cfmNo" type="button">'+esc(tr('cfmNo'))+'</button></div>';
  document.body.appendChild(o);
  o.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;if(t.id==='cfmYes'){o.remove();ok();}else if(t.id==='cfmNo'){o.remove();var fi=document.querySelector('input[data-view=front]');if(fi)fi.value='';}});
}
function dHash(c){var s=document.createElement('canvas');s.width=12;s.height=12;var x=s.getContext('2d');x.drawImage(c,0,0,12,12);var d=x.getImageData(0,0,12,12).data,o=[];for(var i=0;i<d.length;i++)if(i%4<3)o.push(d[i]);return o;}
function fileHash(f){return new Promise(function(res){var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var h=dHash(im);URL.revokeObjectURL(u);res(h);};im.onerror=function(){URL.revokeObjectURL(u);res(null);};im.src=u;});}
function hDist(a,b){if(!a||!b||a.length!==b.length||!a.length)return 99;var n=0;for(var i=0;i<a.length;i++)n+=Math.abs(a[i]-b[i]);return n/a.length;}
function shrink(file,lines,max,q,landscape){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      if(landscape&&im.naturalHeight>im.naturalWidth){URL.revokeObjectURL(u);rej('portrait');return;}
      var k=Math.min(1,(max||1100)/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);var x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      if(lines&&lines.length){
        var f0=Math.max(18,Math.round(c.width/16)),f1=Math.max(14,Math.round(c.width/26)),pd=Math.round(f0*0.35),lh=[Math.round(f0*1.2),Math.round(f1*1.25)],bh=pd*2+lh[0]+(lines.length>1?lh[1]:0),yy=c.height-bh;
        /* time stamp: solid black bar, big bold white date and time, smaller second line (vehicle, company) */
        x.fillStyle='rgba(0,0,0,0.88)';x.fillRect(0,yy,c.width,bh);x.fillStyle='#fff';x.textBaseline='top';
        lines.forEach(function(t,i){var fz=i===0?f0:f1;x.font=(i===0?'bold ':'')+fz+'px Arial,Helvetica,sans-serif';var s=t;while(s.length>4&&x.measureText(s).width>c.width-pd*2)s=s.slice(0,-2);if(s!==t)s=s.replace(/\s+$/,'')+'...';x.fillText(s,pd,yy+pd+(i?lh[0]:0));});
      }
      res(c.toDataURL('image/jpeg',q||0.6).split(',')[1]);
    };
    im.onerror=function(){URL.revokeObjectURL(u);rej();};im.src=u;
  });
}
var BUSY=false;
function submit(){
  fixDept();if(!D.dept){D.step=1;newDraw(true);nerr('f_dept','#fDept');return;}
  if(BUSY)return;if(!stepOk())return;BUSY=true;
  var co=D.company==='__other'?D.companyOther:D.company,its=validItems();
  var body={action:'create',cid:D.cid,hp:'',purpose:D.purpose,company:co.trim(),vehicle:vehVal(),carrier:D.carrier.trim(),icNo:icFull(),purposeText:purposeFull(),dept:D.dept,icRep:D.icRep.trim(),icPhone:D.icPhone.trim(),icPos:D.icPos.trim(),items:its,photos:D.photos};
  $('nSubmit').disabled=true;$('nErr').innerHTML='<span class="sp"></span>'+esc(tr('sending'));
  api(body,120000).then(function(r){return r;},function(){return null;}).then(function(r){
    BUSY=false;
    if(!r){var e1=$('nErr');if(e1)e1.textContent=tr('err_net');var b=$('nSubmit');if(b)b.disabled=false;return;}
    if(!r.ok){var e2=$('nErr');if(e2)e2.textContent=errText(r.err);var b2=$('nSubmit');if(b2)b2.disabled=false;return;}
    LAST={ref:r.ref,qk:r.qk,date:r.date,purpose:D.purpose,carrier:body.carrier,icNo:body.icNo,company:body.company,vehicle:body.vehicle.toUpperCase(),purposeText:body.purposeText,dept:body.dept,icRep:body.icRep,icPos:body.icPos,icPhone:body.icPhone,items:its,siteLead:CFG.siteLead,photos:Object.assign({},D.photos)};
    MINE.unshift({ref:r.ref,token:r.token,vehicle:LAST.vehicle,company:LAST.company,ts:Date.now()});saveMine();
    SUM[r.ref]={ref:r.ref,status:'Awaiting signatures'};
    D=newDraft();ls('gp_draft',null);
    doneOpen();
  });
}

/* ===== done ===== */
function doneOpen(){show('vDone');doneDraw();}
function doneDraw(){
  if(!LAST){homeOpen();return;}
  var h=h1(tr('doneTitle'))+'<div class="note" style="text-align:center">'+esc(tr('refLbl'))+'</div><div class="ref">'+esc(LAST.ref)+'</div>'+'<div class="qr">'+qrSvg(verifyUrl(LAST.ref,LAST.qk))+'</div>';
  h+='<p>'+esc(tr('doneNext'))+'</p><button class="btn amber" id="dPrint" type="button">'+esc(tr('printBoth'))+'</button><button class="btn ghost" id="dPrint1" type="button">'+esc(tr('printOne'))+'</button><button class="btn ghost" id="dPdf" type="button">'+esc(tr('dlPdf'))+'</button><div class="note">'+esc(tr('printHint'))+'</div><button class="btn ghost" id="dOpen" type="button">'+esc(tr('openPass'))+'</button>';
  $('vDone').innerHTML=h;
}
$('vDone').addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;if(t.id==='dPrint')printPass(LAST);else if(t.id==='dPrint1')printPass(LAST,true);else if(t.id==='dPdf')pdfPass(LAST,t);else if(t.id==='dOpen')passOpen(LAST.ref);});

/* ===== QR and print ===== */
function verifyUrl(ref,qk){return APP_URL+'?v='+encodeURIComponent(ref)+(qk?'&k='+encodeURIComponent(qk):'');}
function qrSvg(text){
  try{var q=qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),p='';
    for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))p+='M'+c+' '+r+'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+p+'" fill="#000"/></svg>';
  }catch(e){return '';}
}
var LOGO=document.querySelector('.eh-logo').getAttribute('src');
function dataUri(b){b=String(b||'');return !b?'':(b.indexOf('data:')===0?b:'data:image/jpeg;base64,'+b);}
var PHC={};
/* Pictures for the printout and the viewer: just-submitted passes keep them in memory; otherwise they come from the server (pass token, or the Admin PIN in the Admin view). */
function getPhotos(p){
  return new Promise(function(res){
    var c=(LAST&&LAST.ref===p.ref&&LAST.photos)||PHC[p.ref]||p.photos;
    if(c&&c.front&&c.load){var o0={};ALLV.forEach(function(v){if(c[v])o0[v]=dataUri(c[v]);});PHC[p.ref]=o0;res(o0);return;}
    api({action:'photos',ref:p.ref,token:tokenOf(p.ref),pin:AD&&AD.pin||''},60000).then(function(r){
      if(r&&r.ok&&r.images){var o={};PHV.forEach(function(v){o[v]=dataUri(r.images[v]||(v==='load'?r.images.top:''));});EXV.forEach(function(v){if(r.images[v])o[v]=dataUri(r.images[v]);});PHC[p.ref]=o;res(o);}else res(null);
    },function(){res(null);});
  });
}
function refOk(p){if(p&&!p.date&&p.createdAt)p.date=String(p.createdAt).slice(0,10);if(p&&p.ref&&p.qk&&p.date)return true;try{alert(tr('noRef'));}catch(e){}return false;}
function printPass(p,one){
  if(!refOk(p))return;
  getPhotos(p).then(function(ph){printPassNow(p,ph,!!one);});
}
function stampNow(){
  var d=new Date(Date.now()+7*3600000),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],z=function(n){return (n<10?'0':'')+n;};
  return {txt:z(d.getUTCDate())+' '+M[d.getUTCMonth()]+' '+d.getUTCFullYear()+' '+z(d.getUTCHours())+':'+z(d.getUTCMinutes())+' WIB',file:d.getUTCFullYear()+'-'+z(d.getUTCMonth()+1)+'-'+z(d.getUTCDate())+'_'+z(d.getUTCHours())+'-'+z(d.getUTCMinutes())};
}
function fileBase(p,st){return String(p.ref).replace(/[^A-Za-z0-9_-]/g,'')+'_'+st.file;}
function passHtml(p,ph,one,st){
  var xs=EXV.filter(function(v){return ph&&ph[v];}),tot=(one?1:2)+(xs.length?1:0);
  var rows='',n=Math.max(6,p.items.length);
  for(var i=0;i<n;i++){var it=p.items[i];rows+='<tr><td style="text-align:center;width:9%">'+(it?(i+1):'')+'</td><td>'+(it?esc(it.item):'')+'</td><td style="text-align:center;width:10%">'+(it?esc(it.qty):'')+'</td><td style="text-align:center;width:13%">'+(it?esc(String(it.unit||'').toUpperCase()):'')+'</td></tr>';}
  var h='<div class="pg'+(p.items.length>8?' cmp':'')+'"><table class="hd"><tr><td class="lg" rowspan="3"><img alt="" src="'+LOGO+'"></td><td class="k">Item</td><td class="v">: EOSM-HSSE-FM003</td></tr><tr><td class="k">Revision No</td><td class="v">: Initial Issue</td></tr><tr><td class="k">Date</td><td class="v">: February, 3rd 2026</td></tr></table>';
  h+='<div class="addr">PT EcoOils Jaya Indonesia, Jl Kelapa Sawit II,<br>Kav 6 Kawasan Ekonomi Khusus<br>Sei Mangkei &ndash; Bosar Maligas<br>Simalungun 21183</div>';
  h+='<div class="ttl">MATERIAL GATE PASS</div>';
  h+='<div class="top"><div><div class="ln">SR NO: <span class="u" style="min-width:48mm">'+esc(p.ref)+'</span></div><div class="ln">DATE: <span class="u" style="min-width:48mm">'+esc(fmtD(p.date))+'</span></div>';
  h+='<div class="ln" style="margin-top:3mm">THIS NON-RETURNABLE GATE PASS IS USED FOR</div><div class="ln" style="margin-left:6mm"><span class="chk">'+(p.purpose==='A'?'X':'')+'</span>A.&nbsp; SENDING BACK REJECTED ITEMS TO SUPPLIER</div><div class="ln" style="margin-left:6mm"><span class="chk">'+(p.purpose==='B'?'X':'')+'</span>B.&nbsp; SENDING BACK CONTRACTOR&rsquo;S OWN MATERIAL</div></div><div>'+qrSvg(verifyUrl(p.ref,p.qk))+'</div></div>';
  h+='<div class="ln" style="margin-top:3mm">TO: SECURITY</div><div class="ln">PLEASE ALLOWS MR/MISS: <span class="u" style="min-width:50mm">'+esc(p.carrier)+'</span> &nbsp;'+(/^COURIER /.test(p.icNo||'')?'COURIER (NO ID NO. TAKEN)':'ID NO (KTP/SIM)')+': <span class="u" style="min-width:48mm;white-space:nowrap">'+esc(String(p.icNo||'').split(' | REP ')[0])+'</span></div>';
  h+='<div class="ln">COMPANY NAME: <span class="u" style="min-width:140mm">'+esc(p.company)+'</span></div><div class="ln">VEHICLE NO: <span class="u" style="min-width:140mm">'+esc(isHC(p.vehicle)?'HAND CARRY (NO VEHICLE)':p.vehicle)+'</span></div>';
  h+='<div class="ln">PURPOSE OF TAKING THE ITEM OUT: <span class="u" style="display:block;margin-top:1mm;min-width:0;font-weight:600">'+esc(p.purposeText)+'</span></div>';
  h+='<table class="items" style="margin-top:3mm"><tr><th>S/NO</th><th>ITEM</th><th>QTY.</th><th>UNIT</th></tr>'+rows+'</table>';
  if(one)h+='<div class="ph2"><div><div class="pi">'+(ph&&ph.front?'<img alt="" src="'+ph.front+'">':'')+'</div><small>'+(isHC(p.vehicle)?'MATERIAL AND THE PERSON CARRYING IT':'FRONT VIEW OF THE VEHICLE')+'</small></div><div><div class="pi">'+(ph&&ph.load?'<img alt="" src="'+ph.load+'">':'')+'</div><small>'+(isHC(p.vehicle)?'CLOSE-UP OF THE MATERIAL (LABELS / TAGS)':'MATERIAL LOADED IN THE TRUCK')+'</small></div></div>';
  h+='<div class="sig"><div><b>CARRIED BY:</b><div class="l"></div><small>(Person taking the material out)</small><div style="font-size:9pt">'+esc(p.carrier)+'</div></div><div><b>CHECKED BY:</b><div class="l"></div><small>(IC responsible Person- Lead/Store in charge)</small><div style="font-size:9pt">'+esc(p.icRep+(p.icPos?', '+p.icPos:''))+(p.icPhone?'<br>Tel: '+esc(p.icPhone):'')+'</div></div></div>';
  h+='<div class="sig" style="margin-top:3mm"><div><b>EcoOils Rep:</b><div class="l"></div><small>(Project / Operations - department)</small><div style="font-size:9pt">'+esc(p.dept)+'</div>'+(function(){var cp=courierParts(p.icNo);return cp&&cp.rep?'<div style="font-size:9pt">'+esc(cp.rep+', '+cp.rid)+'</div>':'';})()+'</div><div><b>Approval By:</b><div class="l"></div><small>'+esc(apprCap(p.dept))+'</small><div style="font-size:9pt">'+esc(apprName(p))+'</div></div></div>';
  h+='<div class="ft"><span>COPY: <i>SECURITY / CARRIER / STORES</i></span><span class="pn">'+esc(tr('printedAt'))+' '+esc(st.txt)+' &middot; Page 1 of '+tot+'</span></div></div>';
  if(!one){
    h+='<div class="pg pg2"><table class="hd"><tr><td class="lg" rowspan="3"><img alt="" src="'+LOGO+'"></td><td class="k">Item</td><td class="v">: EOSM-HSSE-FM003</td></tr><tr><td class="k">SR NO</td><td class="v">: '+esc(p.ref)+'</td></tr><tr><td class="k">Date</td><td class="v">: '+esc(fmtD(p.date))+'</td></tr></table>';
    h+='<div class="ttl">MATERIAL GATE PASS &ndash; '+(isHC(p.vehicle)?'MATERIAL PHOTOS':'VEHICLE AND MATERIAL PHOTOS')+'</div>';
    h+='<div class="top"><div><div class="ln">COMPANY: <b>'+esc(p.company)+'</b></div><div class="ln">VEHICLE NO: <b>'+esc(isHC(p.vehicle)?'HAND CARRY (NO VEHICLE)':p.vehicle)+'</b></div><div class="ln">CARRIED BY: <b>'+esc(p.carrier)+'</b></div></div><div>'+qrSvg(verifyUrl(p.ref,p.qk))+'</div></div>';
    h+='<div class="bigph"><div class="pi">'+(ph&&ph.front?'<img alt="" src="'+ph.front+'">':'')+'</div><small>'+(isHC(p.vehicle)?'MATERIAL AND THE PERSON CARRYING IT':'FRONT VIEW OF THE VEHICLE')+'</small></div>';
    h+='<div class="bigph"><div class="pi">'+(ph&&ph.load?'<img alt="" src="'+ph.load+'">':'')+'</div><small>'+(isHC(p.vehicle)?'CLOSE-UP OF THE MATERIAL (LABELS / TAGS)':'MATERIAL LOADED IN THE TRUCK')+'</small></div>';
    h+='<div class="ft"><span>'+esc(p.ref)+'</span><span class="pn">'+esc(tr('printedAt'))+' '+esc(st.txt)+' &middot; Page 2 of '+tot+'</span></div></div>';
  }
  if(xs.length){var pn=one?2:3;
    h+='<div class="pg pg2"><table class="hd"><tr><td class="lg" rowspan="3"><img alt="" src="'+LOGO+'"></td><td class="k">Item</td><td class="v">: EOSM-HSSE-FM003</td></tr><tr><td class="k">SR NO</td><td class="v">: '+esc(p.ref)+'</td></tr><tr><td class="k">Date</td><td class="v">: '+esc(fmtD(p.date))+'</td></tr></table>';
    h+='<div class="ttl">MATERIAL GATE PASS &ndash; ADDITIONAL PHOTOS</div>';
    h+='<div class="top"><div><div class="ln">COMPANY: <b>'+esc(p.company)+'</b></div><div class="ln">VEHICLE NO: <b>'+esc(isHC(p.vehicle)?'HAND CARRY (NO VEHICLE)':p.vehicle)+'</b></div><div class="ln">CARRIED BY: <b>'+esc(p.carrier)+'</b></div></div><div>'+qrSvg(verifyUrl(p.ref,p.qk))+'</div></div>';
    h+='<div class="xgrid">'+xs.map(function(v,i){return '<div><div class="pi"><img alt="" src="'+ph[v]+'"></div><small>ADDITIONAL PHOTO '+(i+1)+'</small></div>';}).join('')+'</div>';
    h+='<div class="ft"><span>'+esc(p.ref)+'</span><span class="pn">'+esc(tr('printedAt'))+' '+esc(st.txt)+' &middot; Page '+pn+' of '+tot+'</span></div></div>';
  }
  return h;
}
function printPassNow(p,ph,one){
  var st=stampNow();
  $('printArea').innerHTML=passHtml(p,ph,one,st);
  /* margin 0 hides the browser header, so the tab title is free to become the file name when the person saves as PDF */
  var old=document.title;document.title=fileBase(p,st);
  var back=function(){document.title=old;window.removeEventListener('afterprint',back);};window.addEventListener('afterprint',back);
  var imgs=$('printArea').querySelectorAll('img'),left=imgs.length,go=function(){if(--left<=0)setTimeout(function(){window.print();},120);};
  if(!left)go();else Array.prototype.forEach.call(imgs,function(im){if(im.complete)go();else{im.onload=go;im.onerror=go;}});
}

/* ===== Download PDF: the same pages as the print, drawn to pictures and packed into a PDF (no library, no paid service) ===== */
function printCss(){
  var o='';
  Array.prototype.forEach.call(document.styleSheets,function(ss){try{Array.prototype.forEach.call(ss.cssRules,function(r){
    if(r.type===4){if(/print/.test(r.media.mediaText))Array.prototype.forEach.call(r.cssRules,function(q){if(q.selectorText&&q.selectorText.indexOf('#printArea')===0)o+=q.cssText;});}
    else if(r.selectorText&&r.selectorText.indexOf('#printArea')===0&&r.cssText.indexOf('display: none')<0)o+=r.cssText;
  });}catch(e){}});
  return o;
}
/* Jost for the PDF pictures (a picture cannot use web fonts by link, so the font file is fetched once and embedded); falls back to Arial when offline */
var JOST=null;
function jostCss(){
  if(JOST!==null)return Promise.resolve(JOST);
  return new Promise(function(res){
    var fin=function(v){if(JOST===null){JOST=v||'';res(JOST);}};setTimeout(function(){fin('');},6000);
    var l=document.querySelector('link[href*="fonts.googleapis.com/css2"]');if(!l||!window.fetch)return fin('');
    fetch(l.href).then(function(r){return r.text();}).then(function(css){
      var parts=css.split(/\/\*\s*/).filter(function(x){return /^latin\s*\*\//.test(x);});
      return Promise.all(parts.map(function(b){
        var m=b.match(/url\((https:[^)]+)\)/);if(!m)return '';
        return fetch(m[1]).then(function(r){return r.arrayBuffer();}).then(function(buf){
          var u=new Uint8Array(buf),bin='';for(var i=0;i<u.length;i+=8192)bin+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
          return b.replace(/^latin\s*\*\//,'').replace(m[0],'url(data:font/woff2;base64,'+btoa(bin)+')');
        });
      }));
    }).then(function(a){fin(a.join('\n'));},function(){fin('');});
  });
}
function pageJpeg(pgHtml,css){
  return new Promise(function(res,rej){
    var W=794,H=1123,box=document.createElement('div');
    box.innerHTML='<style>'+css+'</style><div id="printArea" style="display:block;width:'+W+'px;height:'+H+'px;background:#fff;color:#000;overflow:hidden">'+pgHtml+'</div>';
    var xml=new XMLSerializer().serializeToString(box);
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+xml+'</foreignObject></svg>';
    var im=new Image();
    im.onload=function(){try{
      var c=document.createElement('canvas');c.width=W*2;c.height=H*2;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
      var b=atob(c.toDataURL('image/jpeg',0.9).split(',')[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      res({jpg:u,w:c.width,h:c.height});
    }catch(e){rej(e);}};
    im.onerror=function(){rej(new Error('render'));};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  });
}
function mkPdf(pages,title){
  var parts=[],len=0,offs=[];
  var put=function(x){var u=typeof x==='string'?(function(){var a=new Uint8Array(x.length);for(var i=0;i<x.length;i++)a[i]=x.charCodeAt(i)&255;return a;})():x;parts.push(u);len+=u.length;};
  var N=pages.length*3+4;
  put('%PDF-1.4\n');
  var obj=function(n,body){offs[n]=len;put(n+' 0 obj\n'+body+'\nendobj\n');};
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map(function(_,i){return (3+i*3)+' 0 R';}).join(' ')+'] >>');
  pages.forEach(function(pg,i){
    var a=3+i*3;
    obj(a,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(a+2)+' 0 R >> >> /Contents '+(a+1)+' 0 R >>');
    var cs='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
    obj(a+1,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
    offs[a+2]=len;put((a+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+pg.w+' /Height '+pg.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pg.jpg.length+' >>\nstream\n');put(pg.jpg);put('\nendstream\nendobj\n');
  });
  obj(N-1,'<< /Title ('+String(title).replace(/[()\\]/g,'')+') /Producer (EcoOils Material Gate Pass) >>');
  var xr=len;put('xref\n0 '+N+'\n0000000000 65535 f \n');
  for(var k=1;k<N;k++)put(('0000000000'+offs[k]).slice(-10)+' 00000 n \n');
  put('trailer\n<< /Size '+N+' /Root 1 0 R /Info '+(N-1)+' 0 R >>\nstartxref\n'+xr+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
function saveBlob(blob,name){
  var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove();},5000);
}
function pdfPass(p,btn){
  if(!refOk(p))return;
  var lbl=btn?btn.textContent:'';if(btn){btn.disabled=true;btn.textContent=tr('pdfWait');}
  var done=function(){if(btn){btn.disabled=false;btn.textContent=lbl;}};
  Promise.all([getPhotos(p),jostCss()]).then(function(a){
    var st=stampNow(),box=document.createElement('div');box.innerHTML=passHtml(p,a[0],false,st);
    var css=printCss()+a[1],pgs=Array.prototype.slice.call(box.querySelectorAll('.pg')),list=[];
    return pgs.reduce(function(pr,pg){return pr.then(function(){return pageJpeg(pg.outerHTML,css).then(function(j){list.push(j);});});},Promise.resolve()).then(function(){
      saveBlob(mkPdf(list,fileBase(p,st)),fileBase(p,st)+'.pdf');
    });
  }).then(done,function(){done();alert(tr('pdfFail'));});
}

/* ===== pass detail ===== */
var SG=[];
function tokenOf(ref){for(var i=0;i<MINE.length;i++)if(MINE[i].ref===ref)return MINE[i].token;return '';}
function passOpen(ref){CUR=ref;PASS=null;SG=[];show('vPass');$('vPass').innerHTML=h1(ref)+'<p><span class="sp"></span>'+esc(tr('loading'))+'</p>';passLoad();}
function passLoad(){
  api({action:'get',ref:CUR,token:tokenOf(CUR)}).then(function(r){
    if(!r||!r.ok){$('vPass').innerHTML=h1(CUR)+'<p class="err">'+esc(r?errText(r.err):tr('err_net'))+'</p><button class="btn ghost" id="pBack" type="button">'+esc(tr('back'))+'</button>';return;}
    PASS=r.pass;SUM[PASS.ref]=PASS;passDraw();
  },function(){$('vPass').innerHTML=h1(CUR)+'<p class="err">'+esc(tr('err_net'))+'</p><button class="btn ghost" id="pBack" type="button">'+esc(tr('back'))+'</button>';});
}
function passDraw(){
  var p=PASS;if(!p)return;var x=ST[p.status]||ST['Awaiting signatures'],h=h1(p.ref);
  h+='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+chip(p.status)+'<span class="note">'+esc(fmtD(p.date))+'</span></div><p>'+esc(tr(x[2]))+'</p>';
  if(p.status==='Released')h+='<div class="card"><b>'+esc(tr('releasedBy'))+'</b>: '+esc(p.decidedBy)+'<br><span class="note">'+esc(p.decidedAt)+' WIB</span></div>';
  if(p.status==='Rejected')h+='<div class="card"><b>'+esc(tr('rejReason'))+'</b>: '+esc(p.note)+'<br><span class="note">'+esc(p.decidedBy)+' · '+esc(p.decidedAt)+' WIB</span></div>';
  if(p.status==='Cancelled'&&p.cancelReason)h+='<div class="card">'+esc(p.cancelReason)+'</div>';
  if(p.status==='Awaiting signatures'||p.status==='Pending release'){
    h+='<button class="btn amber" id="pPrint" type="button">'+esc(tr('printBoth'))+'</button><button class="btn ghost" id="pPrint1" type="button">'+esc(tr('printOne'))+'</button><button class="btn ghost" id="pPdf" type="button">'+esc(tr('dlPdf'))+'</button>';
    h+='<h2>'+esc(p.status==='Pending release'?tr('replaceSigned'):tr('upload'))+'</h2><p class="note">'+esc(tr('signedHelp'))+'</p>';
    h+='<div class="tiles">'+SG.map(function(s,i){return '<div class="tile on" style="cursor:default"><img alt="" data-zoom="data:image/jpeg;base64,'+s+'" src="data:image/jpeg;base64,'+s+'"><button class="btn danger sm" type="button" data-sgrm="'+i+'">'+esc(tr('remove'))+'</button></div>';}).join('')+(SG.length<2?'<button type="button" class="tile ph" style="margin:0;font:inherit;color:inherit" data-scan="1"><span style="font-size:28px">&#128247;</span><span>'+esc(SG.length?tr('scanNext'):tr('scanBtn'))+'</span></button>':'')+'</div><input type="file" accept="image/*" id="sgIn" class="hidden">';
    if(SG.length<2)h+='<button class="btn ghost sm" type="button" id="sgFile">'+esc(tr('scanFile'))+'</button>';
    h+='<div class="err" id="pErr"></div>'+(SG.length?'<button class="btn" id="pSend" type="button">'+esc(tr('sendSigned'))+'</button>':'');
  }else h+='<button class="btn ghost" id="pPrint" type="button">'+esc(tr('printAgain'))+'</button><button class="btn ghost" id="pPdf" type="button">'+esc(tr('dlPdf'))+'</button>';
  h+='<h2>'+esc(tr('photosTitle'))+'</h2><div class="row2" id="pPhotos">'+(PHC[p.ref]?takenViews(PHC[p.ref]).map(function(v){return '<div class="pv"><small class="note">'+esc(phl(v,isHC(p.vehicle)))+'</small><img alt="" data-zoom="'+PHC[p.ref][v]+'" src="'+PHC[p.ref][v]+'"></div>';}).join(''):'<div class="note"><span class="sp"></span></div>')+'</div>';
  h+='<h2>'+esc(tr('items'))+'</h2><div class="card"><div class="kv"><span>'+esc(tr('compShort'))+'</span><span>'+esc(p.company)+'</span><span>'+esc(tr('vehShort'))+'</span><span>'+esc(vehTxt(p.vehicle))+'</span><span>'+esc(tr('driver'))+'</span><span>'+esc(p.carrier)+'</span><span>'+esc(tr('purposeText'))+'</span><span>'+esc(p.purposeText)+'</span></div><table class="it"><tr><th>#</th><th>'+esc(tr('itemName'))+'</th><th>'+esc(tr('qty'))+'</th><th>'+esc(tr('unit'))+'</th></tr>'+p.items.map(function(it,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(it.item)+'</td><td>'+esc(it.qty)+'</td><td>'+esc(it.unit)+'</td></tr>';}).join('')+'</table></div>';
  if(p.status==='Awaiting signatures'||p.status==='Pending release')h+='<button class="btn danger" id="pCancel" type="button">'+esc(tr('cancelPass'))+'</button>';
  if(p.status==='Rejected'||p.status==='Expired'||p.status==='Cancelled')h+='<button class="btn" id="pNew" type="button">'+esc(tr('newPass'))+'</button>';
  h+='<button class="btn ghost" id="pBack" type="button">'+esc(tr('back'))+'</button>';
  $('vPass').innerHTML=h;
  if(!PHC[p.ref]&&!PHBUSY[p.ref]){PHBUSY[p.ref]=1;getPhotos(p).then(function(ph){delete PHBUSY[p.ref];if(ph&&PASS&&PASS.ref===p.ref&&CUR===p.ref&&!$('vPass').classList.contains('hidden'))passDraw();else if(!ph){var b=$('pPhotos');if(b)b.innerHTML='';}});}
}
var PHBUSY={};
$('vPass').addEventListener('change',function(e){
  if(e.target.id==='sgIn'){var f=e.target.files&&e.target.files[0];if(!f)return;shrink(f,null,1600,0.7).then(function(p){SG.push(p);passDraw();},function(){var er=$('pErr');if(er)er.textContent=tr('err_bad_photo');});}
});
$('vPass').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.getAttribute('data-scan')){scanOpen(function(p){SG.push(p);passDraw();});return;}
  if(t.id==='sgFile'){var fi=$('sgIn');if(fi)fi.click();return;}
  if(t.id==='pBack'){homeOpen();}
  else if(t.getAttribute('data-sgrm')!==null){SG.splice(+t.getAttribute('data-sgrm'),1);passDraw();}
  else if(t.id==='pPdf'){if(PASS){PASS.siteLead=PASS.siteLead||CFG.siteLead;pdfPass(PASS,t);}}
  else if(t.id==='pPrint'||t.id==='pPrint1'){if(PASS){PASS.siteLead=PASS.siteLead||CFG.siteLead;printPass(PASS,t.id==='pPrint1');}}
  else if(t.id==='pNew'){D=newDraft();newOpen();}
  else if(t.id==='pSend'){
    if(!SG.length){var e0=$('pErr');if(e0)e0.textContent=tr('f_signed');return;}
    if(BUSY)return;BUSY=true;t.disabled=true;$('pErr').innerHTML='<span class="sp"></span>'+esc(tr('sending'));
    api({action:'signed',ref:CUR,token:tokenOf(CUR),photos:SG},120000).then(function(r){return r;},function(){return null;}).then(function(r){
      BUSY=false;
      if(!r){$('pErr').textContent=tr('err_net');t.disabled=false;return;}
      if(!r.ok){$('pErr').textContent=errText(r.err);t.disabled=false;return;}
      SG=[];passLoad();
    });
  }
  else if(t.id==='pCancel'){
    var why=window.prompt(tr('cancelWhy'),'');if(why===null)return;if(!window.confirm(tr('cancelConfirm')))return;
    api({action:'cancel',ref:CUR,token:tokenOf(CUR),reason:why}).then(function(r){if(r&&r.ok)passLoad();else{var er=$('pErr');alert(errText(r&&r.err));}},function(){alert(tr('err_net'));});
  }
});

/* ===== find a pass: by pass number, by KTP / SIM number, or by scanning the QR on the pass ===== */
var FD={q:'',err:'',res:null,take:''};
var REFRE=/MGP-[A-Z0-9]{1,8}-\d{4}-\d{3,}/i;
function findOpen(){FD.err='';FD.res=null;FD.take='';FD.from='';show('vFind');findDraw();}
function findDraw(){
  var h=h1(tr('find'));
  if(FD.take){
    h+='<div class="ref" style="font-size:24px">'+esc(FD.take)+'</div><p class="note">'+esc(tr('takeHelp'))+'</p><label for="fdVeh">'+esc(tr('vehicle'))+'</label><input id="fdVeh" autocapitalize="characters" autocomplete="off"><div class="err" id="fdErr">'+esc(FD.err)+'</div><button class="btn" id="fdTake" type="button">'+esc(tr('takeOver'))+'</button><button class="btn ghost" id="fdBack2" type="button">'+esc(tr('back'))+'</button>';
    $('vFind').innerHTML=h;return;
  }
  h+='<p class="note">'+esc(tr('findHelp2'))+'</p><label for="fdQ">'+esc(tr('fdQ'))+'</label><input id="fdQ" placeholder="'+esc(tr('refPh'))+'" autocapitalize="characters" autocomplete="off" value="'+esc(FD.q)+'"><div class="err" id="fdErr">'+esc(FD.err)+'</div><button class="btn" id="fdGo" type="button">'+esc(tr('findGo'))+'</button><button class="btn amber" id="fdQr" type="button">'+esc(tr('scanQr'))+'</button>';
  if(FD.res&&FD.res.length){h+='<h2>'+esc(tr('found'))+'</h2>'+FD.res.map(function(s){return '<button class="pas" type="button" data-fdopen="'+esc(s.ref)+'"><span><b>'+esc(s.ref)+'</b><small>'+esc(s.company+' · '+vehTxt(s.vehicle)+' · '+fmtD(s.date))+'</small></span>'+chip(s.status)+'</button>';}).join('');}
  h+='<button class="btn ghost" id="fdBack" type="button">'+esc(tr('back'))+'</button>';
  $('vFind').innerHTML=h;
}
function findGo(){
  var q=($('fdQ').value||'').trim();FD.q=q;FD.err='';FD.res=null;
  api({action:'lookup',q:q}).then(function(r){
    if(!r||!r.ok){FD.err=errText(r&&r.err);findDraw();return;}
    if(!r.list.length){FD.err=tr('noMatch');findDraw();return;}
    if(r.list.length===1){FD.from='find';verifyOpen(r.list[0].ref);return;}
    FD.res=r.list;findDraw();
  },function(){FD.err=tr('err_net');findDraw();});
}
$('vFind').addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='fdQ'){e.preventDefault();findGo();}});
$('vFind').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.id==='fdBack')homeOpen();
  else if(t.id==='fdBack2'){FD.take='';FD.err='';findDraw();}
  else if(t.id==='fdGo')findGo();
  else if(t.id==='fdQr'){FD.q=$('fdQ').value;qrScanOpen(function(ref){FD.from='find';verifyOpen(ref);});}
  else if(t.getAttribute('data-fdopen')){FD.from='find';verifyOpen(t.getAttribute('data-fdopen'));}
  else if(t.id==='fdTake'){
    var veh=$('fdVeh').value.trim();
    api({action:'find',ref:FD.take,vehicle:veh}).then(function(r){
      if(!r||!r.ok){FD.err=errText(r&&r.err);findDraw();return;}
      MINE=MINE.filter(function(m){return m.ref!==r.ref;});MINE.unshift({ref:r.ref,token:r.token,vehicle:r.pass.vehicle,company:r.pass.company,ts:Date.now()});saveMine();FD.take='';passOpen(r.ref);
    },function(){FD.err=tr('err_net');findDraw();});
  }
});

/* ===== QR scanner (camera): BarcodeDetector where the phone has it, otherwise jsQR.js loaded from the same site ===== */
var QS={el:null,stream:null,on:false,cb:null,det:null,load:null};
function qrLoadLib(){
  if(window.jsQR)return Promise.resolve();
  if(!QS.load)QS.load=new Promise(function(ok,no){var e=document.createElement('script');e.src='jsQR.js';e.onload=ok;e.onerror=function(){QS.load=null;no();};document.head.appendChild(e);});
  return QS.load;
}
function qrScanClose(){
  QS.on=false;if(QS.stream){QS.stream.getTracks().forEach(function(t){t.stop();});QS.stream=null;}
  if(QS.el)QS.el.classList.add('hidden');
}
function qrScanOpen(cb){
  if(!QS.el){
    var d=document.createElement('div');d.id='qrs';d.className='ovl hidden';
    d.innerHTML='<div class="ovbar"><span id="qrT" style="margin-right:auto;font-weight:300;letter-spacing:.14em;text-transform:uppercase;padding-left:6px"></span><button class="btn ghost sm" id="qrX" type="button" style="width:auto;margin:0">&times;</button></div><video id="qrV" playsinline muted></video><div id="qrBox"></div><div id="qrMsg"></div><canvas id="qrC" class="hidden"></canvas>';
    document.body.appendChild(d);QS.el=d;d.querySelector('#qrX').onclick=qrScanClose;
  }
  QS.cb=cb;var d2=QS.el;d2.classList.remove('hidden');d2.querySelector('#qrT').textContent=tr('scanQr');d2.querySelector('#qrMsg').textContent=tr('qrHelp');
  try{if(!QS.det&&window.BarcodeDetector)QS.det=new BarcodeDetector({formats:['qr_code']});}catch(e){QS.det=null;}
  (QS.det?Promise.resolve():qrLoadLib()).then(function(){return navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});}).then(function(st){
    QS.stream=st;var v=d2.querySelector('#qrV');v.srcObject=st;return v.play();
  }).then(function(){QS.on=true;qrLoop();},function(){d2.querySelector('#qrMsg').textContent=tr('camErr');});
}
function qrGot(raw){
  var m=String(raw||'').match(REFRE);
  if(!m){QS.el.querySelector('#qrMsg').textContent=tr('qrNone');setTimeout(function(){if(QS.stream){QS.on=true;QS.el.querySelector('#qrMsg').textContent=tr('qrHelp');qrLoop();}},1500);return;}
  var f=QS.cb;qrScanClose();if(f)f(m[0].toUpperCase());
}
function qrLoop(){
  if(!QS.on)return;
  var v=QS.el.querySelector('#qrV'),c=QS.el.querySelector('#qrC');
  if(v.readyState>=2&&v.videoWidth){
    if(QS.det){QS.det.detect(v).then(function(r){if(!QS.on)return;if(r&&r.length&&r[0].rawValue){QS.on=false;qrGot(r[0].rawValue);}else setTimeout(qrLoop,150);},function(){QS.det=null;setTimeout(qrLoop,150);});return;}
    if(window.jsQR){
      var w=Math.min(640,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
      var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,w,h);
      var im=x.getImageData(0,0,w,h),r=jsQR(im.data,w,h,{inversionAttempts:'dontInvert'});
      if(r&&r.data){QS.on=false;qrGot(r.data);return;}
    }
  }
  setTimeout(qrLoop,180);
}

/* ===== public verify (QR from a phone camera) ===== */
var VREF='',VRES=null;
var VK='',VSG=[],VAUTO=false,VMSG='';
function verifyOpen(ref,k){
  if(ref!==VREF){VSG=[];VAUTO=false;VMSG='';}
  VREF=ref;VK=k||'';VRES=null;$('vPass').innerHTML='';show('vVerify');verifyDraw();api({action:'verify',ref:ref,k:VK}).then(function(r){VRES=r||{ok:false};verifyDraw();
    /* scanned from the paper and not yet signed-and-uploaded: go straight to the scanner */
    if(VRES.ok&&VRES.upload&&!VAUTO&&!VSG.length){VAUTO=true;scanOpen(function(p){VSG.push(p);verifyDraw();});}
  },function(){VRES={ok:false,err:'net'};verifyDraw();});}
function verifyDraw(){
  var h=h1(tr('title'))+'<div class="ref" style="font-size:24px">'+esc(VREF)+'</div>';
  if(!VRES)h+='<p style="text-align:center"><span class="sp"></span>'+esc(tr('loading'))+'</p>';
  else if(!VRES.ok)h+='<div class="vbox bad"><div class="big">'+esc(errText(VRES.err||'server'))+'</div></div>';
  else if(!VRES.found)h+='<div class="vbox bad"><div class="big">'+esc(tr('v_nf'))+'</div><div>'+esc(tr('v_nf2'))+'</div></div>';
  else{
    var s=VRES.status,cls=s==='Pending release'?'ok':s==='Released'?'ok':s==='Awaiting signatures'?'wait':'bad';
    var k=s==='Pending release'?['v_ready','v_ready2']:s==='Released'?['v_rel','']:s==='Awaiting signatures'?['v_wait','v_wait2']:s==='Rejected'?['v_rej','']:s==='Cancelled'?['v_can','']:['v_exp',''];
    h+='<div class="vbox '+cls+'"><div class="big">'+esc(tr(k[0]))+'</div>'+(k[1]?'<div>'+esc(tr(k[1]))+'</div>':'')+(s==='Released'&&VRES.decidedAt?'<div>'+esc(VRES.decidedAt)+' WIB</div>':'')+'</div>';
    h+='<div class="card"><div class="kv"><span>'+esc(tr('date'))+'</span><span>'+esc(fmtD(VRES.date))+'</span><span>'+esc(tr('compShort'))+'</span><span>'+esc(VRES.company)+'</span><span>'+esc(tr('vehShort'))+'</span><span>'+esc(vehTxt(VRES.vehicle))+'</span><span>'+esc(tr('items'))+'</span><span>'+esc(VRES.items)+'</span></div></div>';
  }
  if(VRES&&VRES.ok&&VRES.found&&VRES.upload){
    h+='<div class="card"><h2 style="margin-top:0">'+esc(tr('upload'))+'</h2><p class="note">'+esc(tr('vUpHelp'))+'</p>';
    h+='<div class="tiles">'+VSG.map(function(x,i){return '<div class="tile on" style="cursor:default"><img alt="" data-zoom="data:image/jpeg;base64,'+x+'" src="data:image/jpeg;base64,'+x+'"><button class="btn danger sm" type="button" data-vsgrm="'+i+'">'+esc(tr('remove'))+'</button></div>';}).join('')+(VSG.length<2?'<button type="button" class="tile ph" style="margin:0;font:inherit;color:inherit" data-vscan="1"><span style="font-size:28px">&#128247;</span><span>'+esc(VSG.length?tr('scanNext'):tr('scanBtn'))+'</span></button>':'')+'</div><input type="file" accept="image/*" id="sgIn" class="hidden">';
    if(VSG.length<2)h+='<button class="btn ghost sm" type="button" id="vFile">'+esc(tr('scanFile'))+'</button>';
    h+='<div class="err" id="vErr">'+esc(VMSG)+'</div>'+(VSG.length?'<button class="btn amber" id="vSend" type="button">'+esc(tr('sendSigned'))+'</button>':'')+'</div>';
  }
  if(VRES&&VRES.ok&&VRES.found){
    if(tokenOf(VREF))h+='<button class="btn" id="vOpen" type="button">'+esc(tr('openPass'))+'</button>';
    else h+='<button class="btn" id="vTake" type="button">'+esc(tr('takeOver'))+'</button>';
  }
  if(FD.from==='find')h+='<button class="btn ghost" id="vBack" type="button">'+esc(tr('back'))+'</button>';
  h+='<a class="btn ghost" href="'+esc(APP_URL)+'">'+esc(tr('openApp'))+'</a>';
  $('vVerify').innerHTML=h;
}

$('vVerify').addEventListener('change',function(e){
  if(e.target.id==='sgIn'){var f=e.target.files&&e.target.files[0];if(!f)return;shrink(f,null,1600,0.7).then(function(p){VSG.push(p);verifyDraw();},function(){VMSG=tr('err_bad_photo');verifyDraw();});}
});
$('vVerify').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.getAttribute('data-vscan')){scanOpen(function(p){VSG.push(p);VMSG='';verifyDraw();});return;}
  if(t.getAttribute('data-vsgrm')!==null){VSG.splice(+t.getAttribute('data-vsgrm'),1);verifyDraw();return;}
  if(t.id==='vFile'){var fi=$('sgIn');if(fi)fi.click();return;}
  if(t.id==='vSend'){
    if(BUSY||!VSG.length)return;BUSY=true;t.disabled=true;$('vErr').innerHTML='<span class="sp"></span>'+esc(tr('sending'));
    api({action:'signed',ref:VREF,k:VK,photos:VSG},120000).then(function(r){return r;},function(){return null;}).then(function(r){
      BUSY=false;
      if(!r){VMSG=tr('err_net');verifyDraw();return;}
      if(!r.ok){VMSG=errText(r.err);verifyDraw();return;}
      VSG=[];VMSG='';var ref=VREF;verifyOpen(ref,'');
    });
    return;
  }
  if(t.id==='vOpen')passOpen(VREF);
  else if(t.id==='vTake'){FD.take=VREF;FD.err='';show('vFind');findDraw();}
  else if(t.id==='vBack'){FD.take='';findDraw();show('vFind');}
});

/* ===== admin ===== */
var AD={pin:ls('gp_apin')||'',list:null,counts:{},q:'',st:'',sel:null,chk:{}};
function adminOpen(){show('vAdmin');if(AD.pin)adminLoad();else adminDraw();}
function adminLoad(){
  api({action:'a_list',pin:AD.pin,q:AD.q,status:AD.st}).then(function(r){
    if(!r||!r.ok){if(r&&r.err==='pin'){AD.pin='';ls('gp_apin',null);}AD.err=(r&&r.err==='pin')?tr('notAdmin'):(r?errText(r.err):tr('err_net'));adminDraw();return;}
    AD.list=r.list;AD.counts=r.counts;AD.err='';adminDraw();
  },function(){AD.err=tr('err_net');adminDraw();});
}
function adminDraw(){
  var h=h1(tr('admin'));
  if(AD.reset){h+='<p class="note">'+esc(tr('rstIntro'))+'</p><label for="rsP1">'+esc(tr('rstNew'))+'</label><input id="rsP1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"><label for="rsP2">'+esc(tr('rstAgain'))+'</label><input id="rsP2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"><div class="err" style="font-weight:600">'+esc(AD.err||'')+'</div><button class="btn" id="rsGo" type="button">'+esc(tr('rstSave'))+'</button>';$('vAdmin').innerHTML=h;return;}
  if(!AD.pin){h+='<label for="adPin">'+esc(tr('pin'))+'</label><input id="adPin" type="password" inputmode="numeric" autocomplete="off" maxlength="12"><div class="err" style="font-weight:600;font-size:17px">'+esc(AD.err||'')+'</div>'+(AD.note?'<div class="note">'+esc(AD.note)+'</div>':'')+'<button class="btn" id="adGo" type="button">'+esc(tr('login'))+'</button><button class="btn ghost" id="adForgot" type="button">'+esc(tr('forgotPin'))+'</button><button class="btn ghost" id="adBack" type="button">'+esc(tr('back'))+'</button>';$('vAdmin').innerHTML=h;return;}
  if(AD.sel){adminDetailDraw(h);return;}
  if(AD.audit){auditDraw(h);return;}
  if(AD.ana){anaDraw(h);return;}
  if(AD.dash){dashDraw(h);return;}
  h+='<div class="row2"><input id="adQ" placeholder="'+esc(tr('search'))+'" value="'+esc(AD.q)+'"><select id="adSt"><option value="">'+esc(tr('all'))+'</option>'+Object.keys(ST).map(function(s){return '<option value="'+esc(s)+'"'+(AD.st===s?' selected':'')+'>'+esc(tr(ST[s][0]))+' ('+(AD.counts[s]||0)+')</option>';}).join('')+'</select></div>';
  h+='<div class="err">'+esc(AD.err||'')+'</div>'+(AD.note?'<div class="note">'+esc(AD.note)+'</div>':'');
  (AD.list||[]).forEach(function(s){h+='<div class="adrow"><input type="checkbox" data-adsel="'+esc(s.ref)+'"'+(AD.chk[s.ref]?' checked':'')+' aria-label="'+esc(s.ref)+'"><button class="pas" type="button" data-adopen="'+esc(s.ref)+'"><span><b>'+esc(s.ref)+'</b><small>'+esc(s.company+' · '+s.vehicle+' · '+s.carrier)+'<br>'+esc(s.createdAt)+'</small></span>'+chip(s.status)+'</button></div>';});
  var nsel=Object.keys(AD.chk).filter(function(k){return AD.chk[k];}).length;
  if(nsel)h+='<button class="btn danger" id="adDelSel" type="button">'+esc(tr('adDeleteSel').replace('{n}',nsel))+'</button>';
  h+='<button class="btn" id="adDash" type="button">'+esc(tr('dash'))+'</button><button class="btn" id="adAna" type="button">'+esc(tr('ana'))+'</button><button class="btn" id="adAudit" type="button">'+esc(tr('audit'))+'</button><button class="btn ghost" id="adCsv" type="button">'+esc(tr('csv'))+'</button><button class="btn ghost" id="adOut" type="button">'+esc(tr('logout'))+'</button><button class="btn ghost" id="adBack" type="button">'+esc(tr('back'))+'</button>';
  $('vAdmin').innerHTML=h;
}

/* ===== v1.26 admin dashboard (all numbers worked out in the browser from the a_dash rows) ===== */
function dMs(x){return x?Date.parse(String(x).replace(' ','T')+'Z'):NaN;}
function dDur(ms){if(!isFinite(ms))return '-';var m=Math.round(ms/60000);return m<90?m+' '+tr('dbMin'):(m/60).toFixed(1)+' '+tr('dbHrs');}
function dAvg(a){a=a.filter(function(x){return isFinite(x)&&x>=0;});return a.length?a.reduce(function(p,c){return p+c;},0)/a.length:NaN;}
function dayAdd(ymd,n){var d=new Date(Date.parse(ymd+'T00:00:00Z')+n*864e5);return d.toISOString().slice(0,10);}
function dashOpen(){
  AD.dash={per:30,rows:null,today:'',err:''};AD.sel=null;adminDraw();
  api({action:'a_dash',pin:AD.pin},60000).then(function(r){
    if(!AD.dash)return;
    if(!r||!r.ok){AD.dash.err=(r&&r.err==='unknown'||r&&r.err==='bad_action')?tr('dbOldBack'):(r?errText(r.err):tr('err_net'));AD.dash.rows=[];}
    else{AD.dash.rows=r.rows;AD.dash.today=r.today;}
    adminDraw();
  },function(){if(AD.dash){AD.dash.err=tr('err_net');AD.dash.rows=[];adminDraw();}});
}
function auditOpen(){
  AD.audit={rows:null,counts:{},err:''};AD.sel=null;adminDraw();
  api({action:'a_audit',pin:AD.pin,days:30},60000).then(function(r){
    if(!AD.audit)return;
    if(!r||!r.ok){AD.audit.err=(r&&(r.err==='action'||r.err==='unknown'))?tr('dbOldBack'):(r?errText(r.err):tr('err_net'));AD.audit.rows=[];}
    else{AD.audit.rows=r.list;AD.audit.counts=r.counts;}
    adminDraw();
  },function(){if(AD.audit){AD.audit.err=tr('err_net');AD.audit.rows=[];adminDraw();}});
}
function auditDraw(h){
  var A=AD.audit;h+='<h2>'+esc(tr('audit'))+'</h2><p class="note">'+esc(tr('auditNote'))+'</p>';
  if(A.rows===null){$('vAdmin').innerHTML=h+'<span class="sp"></span><button class="btn ghost" id="auAuBack" type="button">'+esc(tr('back'))+'</button>';return;}
  if(A.err)h+='<div class="err">'+esc(A.err)+'</div>';
  var c=A.counts||{};h+='<div class="card"><b>'+esc(tr('auOpen'))+': '+(c.Open||0)+' · '+esc(tr('auLate'))+': '+(c.Overdue||0)+' · '+esc(tr('auDone'))+': '+(c.Done||0)+' · '+esc(tr('auInc'))+': '+(c.Inconsistency||0)+'</b></div>';
  A.rows.forEach(function(o){var bad=/inconsistency/i.test(o.status),late=o.status==='Overdue';
    h+='<div class="card" style="border-left:6px solid '+(bad?'#c0392b':late?'#e67e22':o.status==='Open'?'#ffc600':'#44a276')+'"><b>'+esc(o.ref)+'</b> · '+esc(o.company||'')+' · '+esc(o.vehicle||'')+'<br><small>'+esc(o.day)+' · '+esc(o.why)+' · '+esc(o.score)+(o.flags?' ('+esc(o.flags)+')':'')+' · '+esc(o.status)+'<br>'+esc(tr('auBy'))+': '+esc(o.auditor||'-')+(o.role?' ('+esc(o.role)+')':'')+' · '+esc(tr('auRel'))+': '+esc(o.releasedBy||'-')+(o.note?'<br>'+esc(o.note):'')+'</small></div>';});
  if(!A.rows.length&&!A.err)h+='<p class="note">'+esc(tr('auNone'))+'</p>';
  $('vAdmin').innerHTML=h+'<button class="btn ghost" id="auAuBack" type="button">'+esc(tr('back'))+'</button>';
}
function dBar(parts,total){var h='<div class="dbbar">';parts.forEach(function(p){if(p[0]>0)h+='<i style="width:'+(p[0]/total*100).toFixed(1)+'%;background:'+p[1]+'" title="'+esc(p[2])+': '+p[0]+'"></i>';});return h+'</div>';}
function dashDraw(h){
  var D=AD.dash;h+='<h2>'+esc(tr('dash'))+'</h2>';
  h+='<div class="dbper">'+[7,30,90,0].map(function(n){return '<button type="button" class="btn ghost'+(D.per===n?' on':'')+'" data-dbp="'+n+'">'+(n?n+' '+esc(tr('dbDays')):esc(tr('dbAll')))+'</button>';}).join('')+'</div>';
  if(D.rows===null){$('vAdmin').innerHTML=h+'<span class="sp"></span><button class="btn ghost" id="dbBack" type="button">'+esc(tr('back'))+'</button>';return;}
  if(D.err)h+='<div class="err">'+esc(D.err)+'</div>';
  var T0=D.today,from=D.per?dayAdd(T0,-(D.per-1)):'0000-00-00';
  var rows=D.rows.map(function(r){return {ref:r[0],date:r[1],co:r[2],veh:r[3],st:r[4],items:+r[5]||0,cr:r[6],sg:r[7],dc:r[8],pu:r[9]};});
  var inP=rows.filter(function(r){return r.date>=from;});
  var open=rows.filter(function(r){return r.st==='Awaiting signatures'||r.st==='Pending release';});
  var rel=inP.filter(function(r){return r.st==='Released';}),notc=inP.filter(function(r){return r.st==='Expired'||r.st==='Cancelled'||r.st==='Rejected';});
  var tdy=rows.filter(function(r){return r.date===T0;});
  var tiles=[[inP.length,tr('dbTotal')],[tdy.length,tr('dbToday')],[open.length,tr('dbOpen')],[rel.length,tr('dbRel')],[notc.length,tr('dbNot')],[inP.length?Math.round(rel.length/inP.length*100)+'%':'-',tr('dbRate')],[inP.reduce(function(p,r){return p+r.items;},0),tr('dbItems')]];
  h+='<div class="dbtiles">'+tiles.map(function(t){return '<div class="dbt"><b>'+esc(String(t[0]))+'</b><span>'+esc(t[1])+'</span></div>';}).join('')+'</div>';
  if(!inP.length&&!open.length){$('vAdmin').innerHTML=h+'<p class="note">'+esc(tr('dbNoData'))+'</p><button class="btn ghost" id="dbBack" type="button">'+esc(tr('back'))+'</button>';return;}
  /* passes per day */
  var N=D.per?Math.min(D.per,90):30,days=[],i;for(i=N-1;i>=0;i--)days.push(dayAdd(T0,-i));
  var byD={};rows.forEach(function(r){var o=byD[r.date]||(byD[r.date]={t:0,r:0});o.t++;if(r.st==='Released')o.r++;});
  var mx=1;days.forEach(function(d){if(byD[d]&&byD[d].t>mx)mx=byD[d].t;});
  h+='<h2>'+esc(tr('dbPerDay'))+'</h2><div class="card"><div class="dbday">'+days.map(function(d){var o=byD[d]||{t:0,r:0};return '<div title="'+d+': '+o.t+' ('+o.r+' '+esc(tr('dbRel'))+')"><u style="height:'+(o.t/mx*100).toFixed(1)+'%"><s style="height:'+(o.t?o.r/o.t*100:0).toFixed(1)+'%"></s></u></div>';}).join('')+'</div><div class="dbax"><span>'+days[0]+'</span><span>max '+mx+'</span><span>'+days[days.length-1]+'</span></div></div>';
  /* by company */
  var co={};inP.forEach(function(r){var o=co[r.co]||(co[r.co]={t:0,r:0,o:0});o.t++;if(r.st==='Released')o.r++;else if(r.st==='Awaiting signatures'||r.st==='Pending release')o.o++;});
  var cks=Object.keys(co).sort(function(a,b){return co[b].t-co[a].t;}),cm=cks.length?co[cks[0]].t:1;
  h+='<h2>'+esc(tr('dbByCo'))+'</h2><div class="card">'+cks.map(function(k){var o=co[k];return '<div class="dbrow"><span>'+esc(k)+'</span><div style="width:'+(o.t/cm*100).toFixed(1)+'%">'+dBar([[o.r,'var(--green)',tr('dbRel')],[o.o,'var(--amber)',tr('dbOpen')],[o.t-o.r-o.o,'#bbb',tr('dbNot')]],o.t)+'</div><b>'+o.t+'</b></div>';}).join('')+'<div class="dbleg"><i style="background:var(--green)"></i>'+esc(tr('dbRel'))+' <i style="background:var(--amber)"></i>'+esc(tr('dbOpen'))+' <i style="background:#bbb"></i>'+esc(tr('dbNot'))+'</div></div>';
  /* mode + purpose */
  var hc=inP.filter(function(r){return /^HAND CARRY/i.test(r.veh);}).length,pa=inP.filter(function(r){return r.pu==='A';}).length,pb=inP.filter(function(r){return r.pu==='B';}).length;
  h+='<h2>'+esc(tr('dbMode'))+'</h2><div class="card"><div class="dbrow"><span>'+esc(tr('dbVeh'))+'</span><div style="width:'+(inP.length?(inP.length-hc)/inP.length*100:0).toFixed(1)+'%">'+dBar([[1,'var(--amber)','']],1)+'</div><b>'+(inP.length-hc)+'</b></div><div class="dbrow"><span>'+esc(tr('dbHand'))+'</span><div style="width:'+(inP.length?hc/inP.length*100:0).toFixed(1)+'%">'+dBar([[1,'var(--green)','']],1)+'</div><b>'+hc+'</b></div></div>';
  if(pa+pb)h+='<h2>'+esc(tr('dbPurp'))+'</h2><div class="card"><div class="dbrow"><span>'+esc(tr('dbPA'))+'</span><div style="width:'+(pa/(pa+pb)*100).toFixed(1)+'%">'+dBar([[1,'var(--amber)','']],1)+'</div><b>'+pa+'</b></div><div class="dbrow"><span>'+esc(tr('dbPB'))+'</span><div style="width:'+(pb/(pa+pb)*100).toFixed(1)+'%">'+dBar([[1,'var(--green)','']],1)+'</div><b>'+pb+'</b></div></div>';
  /* speed */
  var a1=dAvg(inP.map(function(r){return dMs(r.sg)-dMs(r.cr);})),a2=dAvg(rel.map(function(r){return dMs(r.dc)-dMs(r.sg);}));
  h+='<div class="card"><div class="kv"><span>'+esc(tr('dbAvgSign'))+'</span><span>'+esc(dDur(a1))+'</span><span>'+esc(tr('dbAvgRel'))+'</span><span>'+esc(dDur(a2))+'</span></div></div>';
  /* needs attention: open passes, oldest first */
  open.sort(function(a,b){return a.cr<b.cr?-1:1;});
  h+='<h2>'+esc(tr('dbAttn'))+'</h2>';
  if(!open.length)h+='<p class="note">'+esc(tr('dbNone'))+'</p>';
  open.slice(0,20).forEach(function(r){h+='<div class="adrow"><button class="pas" type="button" data-adopen="'+esc(r.ref)+'"><b>'+esc(r.ref)+'</b> '+esc(r.co)+' '+esc(/^HAND CARRY/i.test(r.veh)?tr('dbHand'):r.veh)+' '+chip(r.st)+'</button></div>';});
  $('vAdmin').innerHTML=h+'<button class="btn ghost" id="dbBack" type="button">'+esc(tr('back'))+'</button>';
}
/* v1.40: Analytics screen (Admin): timing, material, control, contractors. Rows come from a_ana (Code.gs v1.23). */
function anaOpen(){
  AD.ana={per:30,tab:'time',rows:null,err:'',au:{}};AD.dash=null;AD.sel=null;adminDraw();
  api({action:'a_ana',pin:AD.pin,days:0},90000).then(function(r){
    if(!AD.ana)return;
    if(!r||!r.ok){AD.ana.err=(r&&(r.err==='unknown'||r.err==='bad_action'||r.err==='action'))?tr('dbOldBack'):(r?errText(r.err):tr('err_net'));AD.ana.rows=[];}
    else{AD.ana.rows=r.rows;AD.ana.today=r.today;AD.ana.off=r.off||25200000;AD.ana.au=r.audit||{};}
    adminDraw();
  },function(){if(AD.ana){AD.ana.err=tr('err_net');AD.ana.rows=[];adminDraw();}});
}
function anMed(a){a=a.filter(function(x){return isFinite(x)&&x>=0;}).sort(function(x,y){return x-y;});if(!a.length)return NaN;var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;}
function anP90(a){a=a.filter(function(x){return isFinite(x)&&x>=0;}).sort(function(x,y){return x-y;});return a.length?a[Math.min(a.length-1,Math.ceil(a.length*0.9)-1)]:NaN;}
function anCount(list,keyf){var o={};list.forEach(function(x){var k=keyf(x);if(k===''||k==null)return;o[k]=(o[k]||0)+1;});return Object.keys(o).map(function(k){return [k,o[k]];}).sort(function(a,b){return b[1]-a[1];});}
function anBars(arr,labels,color){var mx=Math.max.apply(null,arr.concat([1]));return '<div class="dbday" style="height:90px">'+arr.map(function(n,i){return '<div title="'+esc(labels[i])+': '+n+'"><u style="height:'+(n/mx*100).toFixed(1)+'%;background:'+color+'"></u></div>';}).join('')+'</div><div class="anlb">'+labels.map(function(l,i){return '<span>'+(arr.length>12&&i%3?'':esc(l))+'</span>';}).join('')+'</div>';}
function anRows(list,mxv,color){return list.map(function(p){return '<div class="dbrow"><span title="'+esc(p[0])+'">'+esc(p[0])+'</span><div style="width:'+(p[1]/mxv*100).toFixed(1)+'%;background:'+(color||'var(--green)')+';height:12px"></div><b>'+p[1]+'</b></div>';}).join('');}
function anTiles(t){return '<div class="dbtiles">'+t.map(function(x){return '<div class="dbt"><b>'+esc(String(x[0]))+'</b><span>'+esc(x[1])+'</span></div>';}).join('')+'</div>';}
function anPass(r){return '<div class="adrow"><button class="pas" type="button" data-adopen="'+esc(r.ref)+'"><b>'+esc(r.ref)+'</b> '+esc(r.co)+' '+esc(/^HAND CARRY/i.test(r.veh)?tr('dbHand'):r.veh)+(r.fl.length?' <small>'+esc(r.fl.join(', '))+'</small>':'')+(r.note?' <small>'+esc(r.note)+'</small>':'')+'</button></div>';}
function anNorm(s){return String(s).toLowerCase().replace(/\s+/g,' ').trim();}
function anaCsv(rows){
  var hd=['Ref','Date','Company','Vehicle','Status','Created','Signed copy minutes','Gate minutes','Total minutes','Released by','Purpose','Section','Courier','Flags','Item lines','Items'];
  var data=rows.map(function(r){return [r.ref,r.date,r.co,r.veh,r.st,r.cr?new Date(r.cr+AD.ana.off).toISOString().replace('T',' ').slice(0,16):'',r.sg&&r.cr?Math.round((r.sg-r.cr)/60000):'',r.dc&&r.sg?Math.round((r.dc-r.sg)/60000):'',r.dc&&r.cr?Math.round((r.dc-r.cr)/60000):'',r.by,r.pu,r.sec,r.cour?'yes':'',r.fl.join(' '),r.its.length,r.its.map(function(i){return i[0]+' '+i[1]+' '+i[2];}).join('; ')];});
  var txt=[hd].concat(data).map(function(x){return x.map(function(c){return '"'+String(c==null?'':c).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+txt],{type:'text/csv'}));a.download='gate-pass-analysis.csv';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);
}
function anaDraw(h){
  var A=AD.ana;h+='<h2>'+esc(tr('ana'))+'</h2><p class="note">'+esc(tr('anaNote'))+'</p>';
  h+='<div class="dbper">'+[7,30,90,0].map(function(n){return '<button type="button" class="btn ghost'+(A.per===n?' on':'')+'" data-anp="'+n+'">'+(n?n+' '+esc(tr('dbDays')):esc(tr('dbAll')))+'</button>';}).join('')+'</div>';
  h+='<div class="dbper">'+[['time','anTime'],['mat','anMat'],['ctl','anCtl'],['co','anCo']].map(function(t){return '<button type="button" class="btn ghost'+(A.tab===t[0]?' on':'')+'" data-ant="'+t[0]+'">'+esc(tr(t[1]))+'</button>';}).join('')+'</div>';
  if(A.rows===null){$('vAdmin').innerHTML=h+'<span class="sp"></span><button class="btn ghost" id="anBack" type="button">'+esc(tr('back'))+'</button>';return;}
  if(A.err)h+='<div class="err">'+esc(A.err)+'</div>';
  var from=A.per?dayAdd(A.today,-(A.per-1)):'0000-00-00',OFF=A.off;
  var all=A.rows.map(function(r){return {ref:r[0],date:r[1],co:r[2],veh:r[3],st:r[4],cr:r[5],sg:r[6],dc:r[7],by:r[8],pu:r[9],sec:r[10],cour:r[11],fl:r[12]?r[12].split(','):[],note:r[13],its:r[14]||[],why:r[15]};}).filter(function(r){return r.date>=from;});
  if(!all.length){$('vAdmin').innerHTML=h+'<p class="note">'+esc(tr('dbNoData'))+'</p><button class="btn ghost" id="anBack" type="button">'+esc(tr('back'))+'</button>';return;}
  var rel=all.filter(function(r){return r.st==='Released';}),open=all.filter(function(r){return r.st==='Awaiting signatures'||r.st==='Pending release';});
  var notc=all.filter(function(r){return r.st==='Expired'||r.st==='Cancelled'||r.st==='Rejected';});
  var tSign=all.map(function(r){return r.sg&&r.cr?r.sg-r.cr:NaN;}),tGate=rel.map(function(r){return r.sg&&r.dc?r.dc-r.sg:NaN;}),tTot=rel.map(function(r){return r.dc&&r.cr?r.dc-r.cr:NaN;});
  var hr=function(ms){return new Date(ms+OFF).getUTCHours();},wd=function(ms){return (new Date(ms+OFF).getUTCDay()+6)%7;};
  var pct=function(a,b){return b?Math.round(a/b*100)+'%':'-';};
  if(A.tab==='time'){
    var sameDay=rel.filter(function(r){return r.dc&&r.cr&&new Date(r.dc+OFF).toISOString().slice(0,10)===r.date;}).length;
    h+=anTiles([[dDur(anMed(tSign)),tr('anCreateSign')],[dDur(anMed(tGate)),tr('anSignRel')],[dDur(anMed(tTot)),tr('anTotal')],[dDur(anP90(tTot)),tr('anP90')],[pct(sameDay,rel.length),tr('anSameDay')],[open.length,tr('dbOpen')]]);
    var hc=[],hrl=[],wc=[],hlab=[],i;for(i=0;i<24;i++){hc.push(0);hrl.push(0);hlab.push(String(i));}for(i=0;i<7;i++)wc.push(0);
    all.forEach(function(r){if(r.cr){hc[hr(r.cr)]++;wc[wd(r.cr)]++;}});rel.forEach(function(r){if(r.dc)hrl[hr(r.dc)]++;});
    h+='<h2>'+esc(tr('anHourC'))+'</h2><div class="card">'+anBars(hc,hlab,'var(--amber)')+'</div>';
    h+='<h2>'+esc(tr('anHourR'))+'</h2><div class="card">'+anBars(hrl,hlab,'var(--green)')+'</div>';
    h+='<h2>'+esc(tr('anWeekday'))+'</h2><div class="card">'+anBars(wc,tr('anWd').split(','),'var(--amber)')+'</div>';
    h+='<h2>'+esc(tr('anSlow'))+'</h2>';
    rel.filter(function(r){return r.dc&&r.cr;}).sort(function(a,b){return (b.dc-b.cr)-(a.dc-a.cr);}).slice(0,8).forEach(function(r){h+='<div class="adrow"><button class="pas" type="button" data-adopen="'+esc(r.ref)+'"><b>'+esc(r.ref)+'</b> '+esc(r.co)+' <small>'+esc(dDur(r.dc-r.cr))+'</small></button></div>';});
    open.sort(function(a,b){return a.cr-b.cr;});
    h+='<h2>'+esc(tr('dbAttn'))+'</h2>'+(open.length?'':'<p class="note">'+esc(tr('dbNone'))+'</p>');open.slice(0,15).forEach(function(r){h+=anPass(r);});
  }else if(A.tab==='mat'){
    var lines=0,units={},mats={},wp=0;
    all.forEach(function(r){lines+=r.its.length;r.its.forEach(function(it){var k=anNorm(it[0]);if(!k)return;var m=mats[k]||(mats[k]={n:it[0],p:0,q:{}});m.p++;m.q[it[2]||'-']=(m.q[it[2]||'-']||0)+it[1];units[it[2]||'-']=(units[it[2]||'-']||0)+it[1];});if(r.its.length>=5)wp++;});
    h+=anTiles([[lines,tr('anLines')],[(lines/all.length).toFixed(1),tr('anAvgLines')],[wp,tr('anBig')],[pct(all.filter(function(r){return /^HAND CARRY/i.test(r.veh);}).length,all.length),tr('dbHand')],[pct(all.filter(function(r){return r.cour;}).length,all.length),tr('anCourier')],[pct(all.filter(function(r){return r.pu==='B';}).length,all.length),tr('dbPB')]]);
    var top=Object.keys(mats).map(function(k){return mats[k];}).sort(function(a,b){return b.p-a.p;}).slice(0,15);
    h+='<h2>'+esc(tr('anTopMat'))+'</h2><div class="card">'+top.map(function(m){return '<div class="dbrow" style="grid-template-columns:1fr 36px"><span><b>'+esc(m.n)+'</b><br><small>'+esc(Object.keys(m.q).map(function(u){return m.q[u]+' '+u;}).join(', '))+'</small></span><b>'+m.p+'</b></div>';}).join('')+'</div>';
    h+='<h2>'+esc(tr('anByUnit'))+'</h2><div class="card">'+Object.keys(units).sort(function(a,b){return units[b]-units[a];}).map(function(u){return '<div class="dbrow" style="grid-template-columns:1fr auto"><span>'+esc(u)+'</span><b>'+units[u]+'</b></div>';}).join('')+'<p class="note">'+esc(tr('anUnitNote'))+'</p></div>';
    var rs=anCount(all,function(r){return r.why?anNorm(r.why):'';}).slice(0,8);
    if(rs.length)h+='<h2>'+esc(tr('anReasons'))+'</h2><div class="card">'+anRows(rs,rs[0][1],'var(--amber)')+'</div>';
  }else if(A.tab==='ctl'){
    var FL=['NO_SIGNED','QUICK_RELEASE','AFTER_HOURS','SHARED_ID','REPEAT_VEHICLE','FAR_FROM_GATE','NO_GATE_GPS'],fc={};
    rel.forEach(function(r){r.fl.forEach(function(f){fc[f]=(fc[f]||0)+1;});});
    var flagged=rel.filter(function(r){return r.fl.length;}),major=rel.filter(function(r){return r.fl.indexOf('NO_SIGNED')>=0||r.fl.indexOf('QUICK_RELEASE')>=0;});
    h+=anTiles([[major.length,tr('anMajor')],[flagged.length-major.length,tr('anMinor')],[pct(flagged.length,rel.length),tr('anFlagRate')],[pct(notc.length,all.length),tr('dbNot')],[A.au.done||0,tr('anAudDone')],[A.au.inc||0,tr('auInc')]]);
    h+='<h2>'+esc(tr('anFlags'))+'</h2><div class="card">'+FL.map(function(f){return '<div class="dbrow" style="grid-template-columns:1fr 60px"><span><b>'+esc(tr('fl_'+f))+'</b><br><small>'+esc(tr('fd_'+f))+'</small></span><b>'+(fc[f]||0)+'</b></div>';}).join('')+'</div>';
    var nd=anCount(notc,function(r){return r.st+(r.note?': '+r.note:'');}).slice(0,8);
    h+='<h2>'+esc(tr('anNotDone'))+'</h2><div class="card">'+(nd.length?anRows(nd,nd[0][1],'#c0392b'):'<p class="note">'+esc(tr('dbNone'))+'</p>')+'</div>';
    var by={};rel.forEach(function(r){if(!r.by)return;var o=by[r.by]||(by[r.by]={n:0,g:[],a:0,q:0});o.n++;o.g.push(r.sg&&r.dc?r.dc-r.sg:NaN);if(r.fl.indexOf('AFTER_HOURS')>=0)o.a++;if(r.fl.indexOf('QUICK_RELEASE')>=0)o.q++;});
    h+='<h2>'+esc(tr('anRel'))+'</h2><table class="it adm"><tr><th></th><th>#</th><th>'+esc(tr('anSignRel'))+'</th><th>'+esc(tr('anAfter'))+'</th><th>'+esc(tr('anQuick'))+'</th></tr>'+Object.keys(by).sort(function(a,b){return by[b].n-by[a].n;}).map(function(k){var o=by[k];return '<tr><td>'+esc(k)+'</td><td>'+o.n+'</td><td>'+esc(dDur(anMed(o.g)))+'</td><td>'+o.a+'</td><td>'+o.q+'</td></tr>';}).join('')+'</table>';
    h+='<h2>'+esc(tr('anFlagged'))+'</h2>'+(flagged.length?'':'<p class="note">'+esc(tr('anNoFlag'))+'</p>');
    flagged.sort(function(a,b){return (major.indexOf(b)>=0)-(major.indexOf(a)>=0);}).slice(0,20).forEach(function(r){h+=anPass(r);});
  }else{
    var cs={};all.forEach(function(r){var o=cs[r.co]||(cs[r.co]={n:0,r:0,x:0,t:[],s:[],f:0,l:0,hc:0});o.n++;if(r.st==='Released'){o.r++;if(r.dc&&r.cr)o.t.push(r.dc-r.cr);if(r.fl.length)o.f++;}if(r.st==='Expired'||r.st==='Cancelled'||r.st==='Rejected')o.x++;if(r.sg&&r.cr)o.s.push(r.sg-r.cr);o.l+=r.its.length;if(/^HAND CARRY/i.test(r.veh))o.hc++;});
    h+='<h2>'+esc(tr('anCo'))+'</h2><div style="overflow-x:auto"><table class="it adm"><tr><th></th><th>'+esc(tr('dbTotal'))+'</th><th>'+esc(tr('anRate'))+'</th><th>'+esc(tr('anNotShort'))+'</th><th>'+esc(tr('anCreateSign'))+'</th><th>'+esc(tr('anTotal'))+'</th><th>'+esc(tr('anFlagShort'))+'</th><th>'+esc(tr('anLines'))+'</th></tr>'+Object.keys(cs).sort(function(a,b){return cs[b].n-cs[a].n;}).map(function(k){var o=cs[k];return '<tr><td><b>'+esc(k)+'</b></td><td>'+o.n+'</td><td>'+pct(o.r,o.n)+'</td><td>'+o.x+'</td><td>'+esc(dDur(anMed(o.s)))+'</td><td>'+esc(dDur(anMed(o.t)))+'</td><td>'+o.f+'</td><td>'+o.l+'</td></tr>';}).join('')+'</table></div>';
    var sc=anCount(all,function(r){return r.sec;});
    if(sc.length)h+='<h2>'+esc(tr('anSection'))+'</h2><div class="card">'+anRows(sc,sc[0][1])+'</div>';
    var vh=anCount(all.filter(function(r){return !/^HAND CARRY/i.test(r.veh);}),function(r){return r.veh.toUpperCase();}).filter(function(p){return p[1]>=3;}).slice(0,8);
    if(vh.length)h+='<h2>'+esc(tr('anVeh'))+'</h2><div class="card">'+anRows(vh,vh[0][1],'var(--amber)')+'</div>';
  }
  h+='<button class="btn ghost" id="anCsv" type="button">'+esc(tr('anCsv'))+'</button>';
  A.cur=all;
  $('vAdmin').innerHTML=h+'<button class="btn ghost" id="anBack" type="button">'+esc(tr('back'))+'</button>';
}
/* v1.18: the Admin sees the signed copy pages (and the photos) right inside the pass, tap to zoom */
function adPicsLoad(ref){
  var bt=$('adPicsBtn');if(bt)bt.style.display='none';var e0=$('adPics');if(e0)e0.innerHTML='<span class="sp"></span>';
  api({action:'photos',ref:ref,pin:AD.pin,signed:true},60000).then(function(r){
    var el=$('adPics');if(!el||!AD.sel||AD.sel.pass.ref!==ref)return;
    if(!r||!r.ok||!r.images){el.innerHTML='<p class="note">'+esc(tr('picsFail'))+'</p>';return;}
    var sg=(r.images.signed||[]).filter(function(x){return x;}),h='';
    if(!sg.length&&r.images.signed===undefined)h='<p class="note" style="grid-column:1/-1">'+esc(tr('picsOld'))+'</p>';
    else if(!sg.length)h='<p class="note" style="grid-column:1/-1">'+esc(tr('noSigned'))+'</p>';
    sg.forEach(function(u,i){h+='<div class="pv"><small class="note">'+esc(tr('upload'))+' '+(i+1)+'</small><img alt="" data-zoom="'+u+'" src="'+u+'"></div>';});
    ALLV.forEach(function(v){if(r.images[v])h+='<div class="pv"><small class="note">'+esc(phl(v,isHC(AD.sel.pass.vehicle)))+'</small><img alt="" data-zoom="'+r.images[v]+'" src="'+r.images[v]+'"></div>';});
    el.innerHTML=h;
  },function(){var el=$('adPics');if(el)el.innerHTML='<p class="note">'+esc(tr('picsFail'))+'</p>';});
}
function adminDetailDraw(h){
  var d=AD.sel,p=d.pass;
  if(AD.note)h+='<div class="note" style="font-weight:600">'+esc(AD.note)+'</div>';
  h+='<div class="ref" style="font-size:24px">'+esc(p.ref)+'</div><div>'+chip(p.status)+'</div><div class="card"><div class="kv"><span>'+esc(tr('compShort'))+'</span><span>'+esc(p.company)+'</span><span>'+esc(tr('vehShort'))+'</span><span>'+esc(vehTxt(p.vehicle))+'</span><span>'+esc(tr('driver'))+'</span><span>'+esc(p.carrier+' ('+p.icNo+')')+'</span><span>'+esc(tr('ecoDept'))+'</span><span>'+esc(p.dept)+'</span><span>'+esc(tr('icRepShort'))+'</span><span>'+esc(p.icRep+' '+p.icPos)+'</span><span>'+esc(tr('purposeText'))+'</span><span>'+esc(p.purposeText)+'</span>'+(p.decidedBy?'<span>'+esc(tr('releasedBy'))+'</span><span>'+esc(p.decidedBy+' · '+p.decidedAt)+(p.note?' · '+esc(p.note):'')+'</span>':'')+(d.lat!==''&&d.lat!=null?'<span>GPS</span><span>'+esc(d.lat+', '+d.lng)+'</span>':'')+'</div>';
  h+='<table class="it"><tr><th>#</th><th>'+esc(tr('itemName'))+'</th><th>'+esc(tr('qty'))+'</th><th>'+esc(tr('unit'))+'</th></tr>'+p.items.map(function(it,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(it.item)+'</td><td>'+esc(it.qty)+'</td><td>'+esc(it.unit)+'</td></tr>';}).join('')+'</table></div>';
  h+='<h2>'+esc(tr('links'))+'</h2><div>'+[['front',d.links.front],['load',d.links.load],['top',(d.links.old||[])[0]],['left',(d.links.old||[])[1]],['right',(d.links.old||[])[2]]].filter(function(x){return x[1]&&/^http/.test(x[1])&&!(x[0]==='top'&&x[1]===d.links.load);}).map(function(x){return '<a class="btn ghost sm" target="_blank" rel="noopener" href="'+esc(x[1])+'">'+esc(tr('ph_'+x[0]))+'</a>';}).join('')+d.links.signed.map(function(u,i){return '<a class="btn sm" target="_blank" rel="noopener" href="'+esc(u)+'">'+esc(tr('upload'))+' '+(i+1)+'</a>';}).join('')+'</div>';
  h+='<h2>'+esc(tr('signedCopy'))+'</h2><button class="btn ghost" id="adPicsBtn" type="button">'+esc(tr('showPics'))+'</button><div id="adPics" class="row2"></div>';
  h+='<h2>'+esc(tr('auditLog'))+'</h2><table class="it adm"><tr><th>Time</th><th>Event</th><th>By</th><th>Detail</th></tr>'+d.log.map(function(l){return '<tr><td>'+esc(l.t)+'</td><td>'+esc(l.ev)+'</td><td>'+esc(l.by)+'</td><td>'+esc(l.d)+'</td></tr>';}).join('')+'</table>';
  if(p.status==='Cancelled')h+='<button class="btn" id="adReact" type="button">'+esc(tr('adminReact'))+'</button>';
  if(p.status==='Awaiting signatures'||p.status==='Pending release')h+='<button class="btn danger" id="adCancel" type="button">'+esc(tr('adminCancel'))+'</button>';
  h+='<button class="btn" id="adPrint" type="button">'+esc(tr('printAgain'))+'</button><button class="btn ghost" id="adPdf" type="button">'+esc(tr('dlPdf'))+'</button><button class="btn danger" id="adDel" type="button">'+esc(tr('adDelete'))+'</button><button class="btn ghost" id="adList" type="button">'+esc(tr('back'))+'</button>';
  $('vAdmin').innerHTML=h;
}
$('vAdmin').addEventListener('input',function(e){if(e.target.id==='adQ'){AD.note='';AD.q=e.target.value;clearTimeout(AD.tm);AD.tm=setTimeout(adminLoad,400);}});
$('vAdmin').addEventListener('change',function(e){
  if(e.target.id==='adSt'){AD.st=e.target.value;adminLoad();}
  else if(e.target.getAttribute('data-adsel')){AD.chk[e.target.getAttribute('data-adsel')]=e.target.checked;adminDraw();}
});
function adminDelete(refs){
  if(!refs.length)return;
  if(!window.confirm(tr('delAsk').replace('{n}',refs.length)+'\n\n'+refs.join('\n')))return;
  api({action:'a_delete',pin:AD.pin,refs:refs},60000).then(function(r){
    if(!r||!r.ok){AD.err=errText(r&&r.err);adminDraw();return;}
    refs.forEach(function(x){delete AD.chk[x];delete PHC[x];});MINE=MINE.filter(function(m){return refs.indexOf(m.ref)<0;});saveMine();
    AD.sel=null;AD.note=tr('delDone').replace('{n}',r.deleted.length);adminLoad();
  },function(){AD.err=tr('err_net');adminDraw();});
}
$('vAdmin').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.id==='adBack')homeOpen();
  else if(t.id==='adDash'){AD.ana=null;dashOpen();return;}
  else if(t.id==='adAna'){anaOpen();return;}
  else if(t.id==='anBack'){AD.ana=null;adminLoad();return;}
  else if(t.id==='anCsv'){anaCsv(AD.ana.cur||[]);return;}
  else if(t.getAttribute('data-anp')){AD.ana.per=+t.getAttribute('data-anp');adminDraw();return;}
  else if(t.getAttribute('data-ant')){AD.ana.tab=t.getAttribute('data-ant');adminDraw();return;}
  else if(t.id==='adAudit'){AD.ana=null;auditOpen();return;}
  else if(t.id==='auAuBack'){AD.audit=null;adminLoad();return;}
  else if(t.id==='dbBack'){AD.dash=null;adminLoad();return;}
  else if(t.getAttribute('data-dbp')){AD.dash.per=+t.getAttribute('data-dbp');adminDraw();return;}
  else if(t.id==='adForgot'){AD.err='';AD.note='';t.disabled=true;api({action:'a_forgot'}).then(function(r){AD.note='';if(r&&r.ok)AD.note=tr('rstSent').replace('{m}',r.masked||'');else if(r&&r.err==='pin')AD.err=tr('rstOld');else AD.err=r?errText(r.err):tr('err_net');adminDraw();},function(){AD.err=tr('err_net');adminDraw();});return;}
  else if(t.id==='rsGo'){var p1=$('rsP1').value.trim(),p2=$('rsP2').value.trim();if(!/^\d{6}$/.test(p1)){AD.err=tr('rstSix');adminDraw();return;}if(p1!==p2){AD.err=tr('rstSame');adminDraw();return;}api({action:'a_reset',token:AD.rtok,newPin:p1}).then(function(r){if(r&&r.ok){AD.reset=false;AD.rtok='';AD.err='';AD.note=tr('rstDone');}else AD.err=r?errText(r.err):tr('err_net');adminDraw();},function(){AD.err=tr('err_net');adminDraw();});return;}
  else if(t.id==='adGo'){AD.pin=$('adPin').value.trim();ls('gp_apin',AD.pin);adminLoad();}
  else if(t.id==='adOut'){AD.pin='';AD.list=null;ls('gp_apin',null);adminDraw();}
  else if(t.id==='adList'){AD.sel=null;adminDraw();}
  else if(t.id==='adPicsBtn'){adPicsLoad(AD.sel.pass.ref);}
  else if(t.getAttribute('data-adopen')){api({action:'a_get',pin:AD.pin,ref:t.getAttribute('data-adopen')}).then(function(r){if(r&&r.ok){AD.sel=r;adminDraw();}else{AD.err=errText(r&&r.err);adminDraw();}});}
  else if(t.id==='adReact'){if(!window.confirm(tr('reactAsk')))return;var rf=AD.sel.pass.ref;t.disabled=true;api({action:'a_reactivate',pin:AD.pin,ref:rf}).then(function(r){if(!r||!r.ok){AD.err=(r&&(r.err==='unknown'||r.err==='bad_action'||r.err==='action'))?tr('dbOldBack'):errText(r&&r.err);t.disabled=false;adminDraw();return;}api({action:'a_get',pin:AD.pin,ref:rf}).then(function(g){if(g&&g.ok)AD.sel=g;AD.err='';AD.note=tr('reactDone')+(r.dateMoved?' '+tr('reactDate').replace('{d}',r.date):'');adminDraw();});},function(){AD.err=tr('err_net');t.disabled=false;adminDraw();});}
  else if(t.id==='adCancel'){var why=window.prompt(tr('cancelWhy'),'');if(why===null)return;api({action:'a_cancel',pin:AD.pin,ref:AD.sel.pass.ref,reason:why}).then(function(r){AD.sel=null;adminLoad();});}
  else if(t.id==='adPrint'){var p=AD.sel.pass;p.siteLead=p.siteLead||CFG.siteLead;printPass(p);}
  else if(t.id==='adPdf'){var p2=AD.sel.pass;p2.siteLead=p2.siteLead||CFG.siteLead;pdfPass(p2,t);}
  else if(t.id==='adDel'){adminDelete([AD.sel.pass.ref]);}
  else if(t.id==='adDelSel'){adminDelete(Object.keys(AD.chk).filter(function(k){return AD.chk[k];}));}
  else if(t.id==='adCsv'){csv();}
});
function csv(){
  var rows=[['Ref','Date','Company','Vehicle','Carrier','Items','Status','Created','Signed','Decided by','Decided at','Note']].concat((AD.list||[]).map(function(s){return [s.ref,s.date,s.company,s.vehicle,s.carrier,s.items,s.status,s.createdAt,s.signedAt,s.decidedBy,s.decidedAt,s.note];}));
  var txt=rows.map(function(r){return r.map(function(c){return '"'+String(c==null?'':c).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+txt],{type:'text/csv'}));a.download='material-gate-passes.csv';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);
}

/* ===== start ===== */
(function(){
  applyLang();
  var m=/[?&]v=([^&#]+)/.exec(location.search);
  var mk=/[?&]k=([A-Za-z0-9]+)/.exec(location.search);
  var rp=/[?&]resetpin=([0-9a-f]{64})/.exec(location.search);
  if(rp){AD.reset=true;AD.rtok=rp[1];try{history.replaceState(null,'',location.pathname);}catch(e){}show('vAdmin');adminDraw();return;}
  if(m){verifyOpen(decodeURIComponent(m[1]).toUpperCase(),mk?mk[1]:'');return;}
  homeOpen();
})();
setInterval(function(){if(!document.hidden&&!$('vHome').classList.contains('hidden'))homeLoad();},60000);

/* ===== photo viewer: zoom in / out, pinch, drag, double-tap ===== */
var ZM={el:null,img:null,s:1,x:0,y:0,pt:{},d0:0,s0:1};
function zmApply(){if(ZM.s<=1){ZM.s=1;ZM.x=0;ZM.y=0;}ZM.img.style.transform='translate('+ZM.x+'px,'+ZM.y+'px) scale('+ZM.s+')';}
function zmSet(s){ZM.s=Math.max(1,Math.min(6,s));zmApply();}
function zmBuild(){
  if(ZM.el)return;
  var d=document.createElement('div');d.id='zm';d.className='ovl hidden';
  d.innerHTML='<div class="ovbar"><button type="button" id="zmOut" aria-label="Zoom out">&minus;</button><button type="button" id="zmIn" aria-label="Zoom in">+</button><button type="button" id="zmRs">1:1</button><button type="button" id="zmX" aria-label="Close">&times;</button></div><div class="zmst"><img alt="" id="zmImg"></div>';
  document.body.appendChild(d);ZM.el=d;ZM.img=d.querySelector('#zmImg');
  var st=d.querySelector('.zmst');
  d.querySelector('#zmIn').onclick=function(){zmSet(ZM.s*1.5);};
  d.querySelector('#zmOut').onclick=function(){zmSet(ZM.s/1.5);};
  d.querySelector('#zmRs').onclick=function(){zmSet(1);};
  d.querySelector('#zmX').onclick=zoomClose;
  st.addEventListener('wheel',function(e){e.preventDefault();zmSet(ZM.s*(e.deltaY<0?1.2:1/1.2));},{passive:false});
  st.addEventListener('dblclick',function(){zmSet(ZM.s>1?1:2.5);});
  st.addEventListener('pointerdown',function(e){try{st.setPointerCapture(e.pointerId);}catch(x){}ZM.pt[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(ZM.pt);if(k.length===2){var a=ZM.pt[k[0]],b=ZM.pt[k[1]];ZM.d0=Math.hypot(a.x-b.x,a.y-b.y);ZM.s0=ZM.s;}});
  st.addEventListener('pointermove',function(e){
    var p=ZM.pt[e.pointerId];if(!p)return;var k=Object.keys(ZM.pt);
    if(k.length===2){ZM.pt[e.pointerId]={x:e.clientX,y:e.clientY};var a=ZM.pt[k[0]],b=ZM.pt[k[1]],dd=Math.hypot(a.x-b.x,a.y-b.y);if(ZM.d0>0)zmSet(ZM.s0*dd/ZM.d0);}
    else if(ZM.s>1){ZM.x+=e.clientX-p.x;ZM.y+=e.clientY-p.y;ZM.pt[e.pointerId]={x:e.clientX,y:e.clientY};zmApply();}
  });
  var up=function(e){delete ZM.pt[e.pointerId];};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
}
function zoomOpen(src){if(!src)return;zmBuild();ZM.img.src=src;ZM.s=1;ZM.x=0;ZM.y=0;zmApply();ZM.pt={};ZM.el.classList.remove('hidden');}
function zoomClose(){if(ZM.el)ZM.el.classList.add('hidden');}
document.addEventListener('click',function(e){var im=e.target&&e.target.closest&&e.target.closest('img[data-zoom]');if(im){e.preventDefault();zoomOpen(im.getAttribute('data-zoom'));}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){zoomClose();scanClose();qrScanClose();}});

/* ===== document scanner for the signed copy: camera with a page frame, cropped to the frame, cleaned up like a scan ===== */
var SC={el:null,stream:null,cb:null,shot:null};
function scanClose(){if(SC.stream){SC.stream.getTracks().forEach(function(t){t.stop();});SC.stream=null;}if(SC.el)SC.el.classList.add('hidden');SC.shot=null;}
function scanBuild(){
  if(SC.el)return;
  var d=document.createElement('div');d.id='scn';d.className='ovl hidden';
  d.innerHTML='<video id="scV" playsinline muted autoplay></video><div id="scF"></div><div class="ovbar"><span id="scT"></span><button type="button" id="scX" aria-label="Close">&times;</button></div><div id="scMsg"></div><img id="scP" alt="" class="hidden"><div class="scbt"><button type="button" class="btn ghost" id="scFile"></button><button type="button" id="scShot" aria-label="Capture"></button><button type="button" class="btn ghost hidden" id="scRe"></button><button type="button" class="btn hidden" id="scUse"></button></div>';
  document.body.appendChild(d);SC.el=d;
  d.querySelector('#scX').onclick=scanClose;
  d.querySelector('#scFile').onclick=function(){scanClose();var fi=$('sgIn');if(fi)fi.click();};
  d.querySelector('#scShot').onclick=scanShot;
  d.querySelector('#scRe').onclick=function(){scanMode('live');};
  d.querySelector('#scUse').onclick=function(){var s=SC.shot,cb=SC.cb;scanClose();if(s&&cb)cb(s);};
}
function scanMode(m){
  var d=SC.el;d.querySelector('#scV').classList.toggle('hidden',m!=='live');d.querySelector('#scF').classList.toggle('hidden',m!=='live');
  d.querySelector('#scP').classList.toggle('hidden',m!=='prev');d.querySelector('#scShot').classList.toggle('hidden',m!=='live');d.querySelector('#scFile').classList.toggle('hidden',m!=='live');
  d.querySelector('#scRe').classList.toggle('hidden',m!=='prev');d.querySelector('#scUse').classList.toggle('hidden',m!=='prev');
  d.querySelector('#scMsg').textContent=m==='live'?tr('scanHelp'):tr('scanCheck');
}
function scanOpen(cb){
  scanBuild();SC.cb=cb;SC.shot=null;var d=SC.el;
  d.querySelector('#scT').textContent=tr('scanTitle');d.querySelector('#scFile').textContent=tr('scanFile');d.querySelector('#scRe').textContent=tr('scanRetake');d.querySelector('#scUse').textContent=tr('scanUse');
  d.classList.remove('hidden');
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){scanClose();var fi=$('sgIn');if(fi)fi.click();return;}
  scanMode('live');d.querySelector('#scMsg').textContent=tr('scanStart');
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}},audio:false}).then(function(st){
    SC.stream=st;var v=d.querySelector('#scV');v.srcObject=st;v.play&&v.play().catch(function(){});scanMode('live');scanFrame();
  },function(){scanClose();var fi=$('sgIn');if(fi){alert(tr('scanNoCam'));fi.click();}});
}
function scanFrame(){
  var d=SC.el,cw=d.clientWidth,ch=d.clientHeight,fh=Math.min(ch-210,(cw*0.92)*1.414),fw=fh/1.414,f=d.querySelector('#scF');
  f.style.width=Math.round(fw)+'px';f.style.height=Math.round(fh)+'px';f.style.left=Math.round((cw-fw)/2)+'px';f.style.top=Math.round(Math.max(56,(ch-fh)/2-30))+'px';
}
window.addEventListener('resize',function(){if(SC.el&&!SC.el.classList.contains('hidden'))scanFrame();});
function scanShot(){
  var d=SC.el,v=d.querySelector('#scV'),f=d.querySelector('#scF');if(!v.videoWidth){return;}
  var cr=d.getBoundingClientRect(),fr=f.getBoundingClientRect(),vw=v.videoWidth,vh=v.videoHeight,cw=cr.width,ch=cr.height,sc=Math.max(cw/vw,ch/vh),ox=(vw*sc-cw)/2,oy=(vh*sc-ch)/2;
  var sx=Math.max(0,(fr.left-cr.left+ox)/sc),sy=Math.max(0,(fr.top-cr.top+oy)/sc),sw=Math.min(vw-sx,fr.width/sc),sh=Math.min(vh-sy,fr.height/sc);
  var k=Math.min(1,1700/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);
  var x=c.getContext('2d');x.drawImage(v,sx,sy,sw,sh,0,0,c.width,c.height);
  SC.shot=c.toDataURL('image/jpeg',0.8).split(',')[1];   /* colour copy: no grey, no black-and-white */
  d.querySelector('#scP').src='data:image/jpeg;base64,'+SC.shot;scanMode('prev');
}

