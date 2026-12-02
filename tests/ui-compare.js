// 지급기간 비교 화면 시험 (jsdom 필요): node tests/ui-compare.js — ui-fixedterm.js와 같은 방식
const { JSDOM, VirtualConsole } = require('jsdom'); const path=require('path');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/fonts/.test(e.message))errs.push(e.message)});
(async()=>{
const dom=await JSDOM.fromFile(path.join(__dirname,'..','index.html'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const st={};Object.defineProperty(w,'localStorage',{value:{getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=v},removeItem(){}}});w.fetch=()=>Promise.reject(new Error('offline'));}});
const w=dom.window,d=w.document;w.Element.prototype.scrollIntoView=function(){};await new Promise(r=>setTimeout(r,1500));
const $=id=>d.getElementById(id);let fail=0;const ok=(c,m)=>{console.log((c?'OK ':'FAIL ')+m);if(!c)fail++;};
const mk=(t,first,imin,g)=>({status:'ok',method:t?'04':'01',methodName:t?`확정혼합(${t}년)`:'종신지급',payTerm:t,label:t?`확정혼합 ${t}년`:'종신 정액형',lump:0,lumpUsed:t?imin:0,imax:200000000,imin:t?imin:null,housePrc:500000000,notes:[],rows:[{label:'정액형',first}],guarantee:{amount:g,amount120:Math.round(g*1.2),setAmount:Math.round(g*1.5),tax:1}});
const all={compare:true,age:65,terms:[10,15,20],housePrc:500000000,notes:[],cols:[mk(0,300000,0,900e6),mk(10,520000,10e6,850e6),mk(15,410000,11e6,860e6),mk(20,360000,12e6,880e6)]};
ok([...$('payTerm').options].map(o=>o.value).join(',')==='0,-1'&&$('payTerm').value==='0','지급기간은 종신·확정 두 항목뿐, 기본값은 종신');
w.showCompareCol(all,0);
ok($('pThead').querySelectorAll('th').length===5,'열 4개');
ok(d.querySelectorAll('input[name=pay_type]:checked')[0].value==='종신지급','처음에는 종신 정액형이 신청서에 반영');
[...$('pThead').querySelectorAll('button')][2].click();
ok($('pay_hwakjung').value==='정액형(15년)'&&d.querySelectorAll('input[name=pay_type]:checked')[0].value==='확정혼합','15년 열 클릭 → 신청서 확정혼합 정액형(15년)');
ok($('summary').textContent.includes('확정혼합(15년)')&&$('gAmt').textContent.includes('860,000,000'),'요약 줄·보증금액이 15년 열 값');
ok(errs.length===0,'스크립트 오류 없음 '+errs.join('|'));
console.log(fail?'FAILED':'ALL PASS');process.exit(fail?1:0)})();
