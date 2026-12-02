const { JSDOM, VirtualConsole } = require('jsdom'); const path=require('path');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/fonts/.test(e.message))errs.push(e.message)});
(async()=>{
const dom=await JSDOM.fromFile(path.join(__dirname,'..','index.html'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const st={};Object.defineProperty(w,'localStorage',{value:{getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=v},removeItem(){}}});w.fetch=()=>Promise.reject(new Error('offline'));}});
const w=dom.window,d=w.document;w.Element.prototype.scrollIntoView=function(){};await new Promise(r=>setTimeout(r,1500));
const $=id=>d.getElementById(id);const fire=(e,t)=>e.dispatchEvent(new w.Event(t,{bubbles:true}));
const opts=()=>[...$('payTerm').options].map(o=>o.value+(o.disabled?'x':'')).join(',');
console.log('초기',opts());
console.log('fn',typeof w.updatePayTermOptions);$('ownerBirth').value='540101';fire($('ownerBirth'),'input');console.log('72세',opts());
$('ownerBirth').value='660101';fire($('ownerBirth'),'input');console.log('60세',opts());
$('payTerm').value='20';
const r={status:'ok',method:'04',methodName:'확정혼합(20년)',payTerm:20,lump:0,lumpUsed:10000000,imax:200000000,imin:10000000,housePrc:500000000,notes:[],rows:[{label:'정액형',first:500000,after:500000}],guarantee:{amount:938000000,amount120:1125000000,setAmount:1392000000,tax:1670400}};
w.S.pensionRes=r;w.renderPension(r);w.applyPensionToApplication(r,0);
console.log($('summary').textContent.replace(/\s+/g,' ').slice(0,200));
console.log('신청서',$('pay_hwakjung').value,[...d.querySelectorAll('input[name=pay_type]:checked')].map(x=>x.value));
console.log('chart',$('gChart').textContent.slice(0,30),'errors',errs);process.exit(0)})();
