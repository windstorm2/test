// 지급기간 비교(payTerm=-1) 시험: node tests/worker-compare.mjs
import w from '../worker/worker.js';
import assert from 'node:assert/strict';
let calls=[];
// 열마다 값이 달라지도록 지급기간코드에 따라 월지급금·의무설정인출한도를 바꾼 가짜 응답
globalThis.fetch=async(u)=>{const p=new URL(u).searchParams;calls.push(Object.fromEntries(p));
 const t=Number(p.get('payTermCd'))||0;
 return new Response(JSON.stringify({header:{resultCode:'00'},body:{item:{monPmtAmt:String((p.get('wdrwLmtSetpAmt')?500000:400000)+t*1000),lmaxAmt:'200000000',lminAmt:String(10000000+t*100000)}}}));};
const env={DATA_GO_KR_KEY:'k',LONGTERM_AVG_IR:'4.89',HP_GROWTH_RATE:'2.5'};
const call=async(body)=>{calls=[];const r=await w.fetch(new Request('https://x.workers.dev/api/pension',{method:'POST',body:JSON.stringify(body)}),env);return [r.status,await r.json()];};
const year=new Date().getFullYear();
const birthOf=age=>String(year-age)+'0101'; // 1월 1일생이면 올해 만 나이 = 올해 − 출생연도
const base={housePrc:500000000,lump:0,payTerm:-1};
const CASES=[[55,[0,20,25,30]],[58,[0,20,25]],[60,[0,15,20,25]],[64,[0,15,20]],[65,[0,10,15,20]],[69,[0,10,15]],[74,[0,10,15]]];
for (const [age,want] of CASES) {
  const [s,j]=await call({...base,ownerBirth:birthOf(age)});
  assert.equal(s,200,'status '+age);
  assert.equal(j.compare,true);
  assert.deepEqual(j.cols.map(c=>c.payTerm),want,'열 구성 '+age+'세');
  const fixed=j.cols.filter(c=>c.payTerm>0);
  assert.equal(new Set(fixed.map(c=>c.imin)).size,fixed.length,'열마다 의무설정인출한도가 따로 담겨야 함');
  fixed.forEach(c=>{assert.ok(c.lumpUsed>=c.imin);assert.ok(c.rows[0].first>0);assert.ok(c.guarantee,'열마다 보증금액');assert.equal(c.label,'확정혼합 '+c.payTerm+'년');});
  const life=j.cols[0]; assert.equal(life.rows.length,1,'종신 열은 정액형만'); assert.equal(life.label,'종신 정액형');
  assert.equal(calls.filter(c=>c.pnsnPayMthdDvcd==='04').length,2*fixed.length,'확정 기간당 호출 2번');
  assert.ok(calls.length<=11,'호출 수 '+calls.length);
  console.log('OK',age+'세',want.join('/'),'호출',calls.length);
}
// 대상 기간이 없는 나이(54세)는 종신 열만
let [s,j]=await call({...base,ownerBirth:birthOf(54)});
assert.deepEqual(j.cols.map(c=>c.payTerm),[0]); assert.ok(j.notes.length>=1); console.log('OK 54세 종신만');
// 기존 동작: 단일 기간·종신
[s,j]=await call({housePrc:500000000,lump:0,payTerm:20,ownerBirth:birthOf(60)});
assert.equal(s,200); assert.ok(!j.compare); assert.equal(j.payTerm,20); console.log('OK 단일 20년');
[s,j]=await call({housePrc:500000000,lump:0,ownerBirth:birthOf(74)});
assert.equal(s,200); assert.ok(!j.compare); assert.ok(j.rows.length>1); console.log('OK 종신 기존(증액형 열 유지)');
// 잘못된 생년월일은 오류
[s,j]=await call({...base,ownerBirth:'abc'}); assert.ok(j.error); console.log('OK 입력 오류',s,j.error);
console.log('ALL PASS');
