// 지급기간 비교 화면 로직 시험 (의존 패키지 없음): node tests/compare-logic.js
const vm=require('vm'),fs=require('fs'),path=require('path');
let fail=0; const ok=(c,m)=>{console.log((c?'OK ':'FAIL ')+m); if(!c) fail++;};
const code=fs.readFileSync(path.join(__dirname,'..','js','pension.js'),'utf8');
const el=()=>({innerHTML:'',textContent:'',style:{}});
const els={pThead:el(),pTbody:el()};
const mkSel=v=>{const o=['0','-1','10','15','20','25','30'].map(x=>({value:x,disabled:false,textContent:''}));
  return {value:v,options:o,get selectedIndex(){return o.findIndex(x=>x.value===this.value)},querySelector(q){const m=q.match(/value="(-?\d+)"/);return o.find(x=>x.value===m[1])||null}};};
let sel=mkSel('0'),age=65;
const ctx={S:{pensionRes:null,pensionAll:null,cmpIdx:0,pickedCol:0},won:v=>Number(v).toLocaleString('en-US'),$:id=>id==='payTerm'?sel:els[id],colInputs:()=>({age}),localStorage:{}};
vm.createContext(ctx); vm.runInContext(code,ctx);
const rendered=[],applied=[]; ctx.renderPension=r=>rendered.push(r); ctx.applyPensionToApplication=(r,i)=>applied.push([r,i]);
const mk=(t,first,imin,g)=>({status:'ok',method:t?'04':'01',methodName:t?`확정혼합(${t}년)`:'종신지급',payTerm:t,label:t?`확정혼합 ${t}년`:'종신 정액형',lump:0,lumpUsed:t?imin:0,imax:200000000,imin:t?imin:null,housePrc:500000000,notes:t?[`${t}년 안내`]:[],rows:[{label:'정액형',first}],guarantee:{amount:g,amount120:Math.round(g*1.2),setAmount:g*1.5}});
const all={compare:true,age:65,terms:[10,15,20],housePrc:500000000,notes:['공통 안내'],cols:[mk(0,300000,0,900e6),mk(10,520000,10e6,850e6),mk(15,410000,11e6,860e6),mk(20,360000,12e6,880e6)]};
// 표
let t=ctx.compareTableHtml(all,2);
ok((t.thead.match(/<th/g)||[]).length===5,'65세 열 4개 + 구분');
ok(t.thead.includes('pickPensionCol(3)')&&t.thead.includes('종신 정액형')&&t.thead.includes('확정혼합 10년'),'열 이름·선택 버튼');
ok((t.tbody.match(/picked-col/g)||[]).length===(t.tbody.match(/<tr>/g)||[]).length,'선택 열(15년)이 모든 행에서 강조');
ok(t.tbody.includes('+220,000원')&&t.tbody.includes('+60,000원')&&t.tbody.includes('+110,000원'),'종신 정액형 대비 월지급금 차이');
ok(t.tbody.includes('의무설정인출한도')&&t.tbody.includes('10,000,000원')&&t.tbody.includes('850,000,000원'),'의무설정인출한도·보증금액 표시');
// 열 선택
ctx.showCompareCol(all,2);
ok(ctx.S.pensionAll===all&&ctx.S.cmpIdx===2&&ctx.S.pickedCol===0,'선택 상태 저장');
ok(ctx.S.pensionRes.payTerm===15&&ctx.S.pensionRes.guarantee.amount===860e6,'S.pensionRes가 선택한 열');
ok(JSON.stringify(ctx.S.pensionRes.notes)==='["공통 안내","15년 안내"]','안내 문구 = 공통 + 열');
ok(rendered.length===1&&rendered[0]===ctx.S.pensionRes&&applied[0][0]===ctx.S.pensionRes&&applied[0][1]===0,'요약·신청서가 선택한 열로 호출');
ok(els.pThead.innerHTML.includes('✓ 신청서 반영됨')&&els.pTbody.innerHTML.includes('860'),'비교 표가 렌더 뒤 다시 그려짐');
ctx.showCompareCol(all,0); ok(ctx.S.pensionRes.method==='01'&&all.cols[2].notes.length===1,'종신 열 선택, 원본 열 보존');
// 지급기간 선택 항목
const st=a=>{age=a;sel=mkSel('-1');ctx.updatePayTermOptions();return sel.options.map(o=>o.value+(o.disabled?'x':'')).join(',')+'|'+sel.value;};
ok(st(65)==='0,-1,10,15,20,25x,30x|-1','65세: 10·15·20 선택 가능, 비교 선택 유지');
ok(st(56)==='0,-1,10x,15x,20,25,30|-1','56세: 20·25·30');
ok(st(54)==='0,-1x,10x,15x,20x,25x,30x|0','54세: 비교 항목 비활성 → 종신으로 되돌림');
ok(st(75)==='0,-1x,10x,15x,20x,25x,30x|0','75세: 대상 기간 없음');
ok(sel.options[1].textContent.includes('대상 기간 없음'),'비활성 사유 표기');
console.log(fail?'FAILED '+fail:'ALL PASS'); process.exit(fail?1:0);
