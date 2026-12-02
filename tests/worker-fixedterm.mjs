import w from '../worker/worker.js';
const calls=[];
globalThis.fetch=async(u)=>{const p=new URL(u).searchParams;calls.push(Object.fromEntries(p));
 return new Response(JSON.stringify({header:{resultCode:'00'},body:{item:{monPmtAmt:p.get('wdrwLmtSetpAmt')?'500000':'400000',lmaxAmt:'200000000',lminAmt:'10000000'}}}));};
const env={DATA_GO_KR_KEY:'k',LONGTERM_AVG_IR:'4.89',HP_GROWTH_RATE:'2.5'};
const call=async(body)=>{const r=await w.fetch(new Request('https://x.workers.dev/api/pension',{method:'POST',body:JSON.stringify(body)}),env);return [r.status,await r.json()];};
const base={housePrc:500000000,lump:0,payTerm:20};
// 연소자 만나이 약 60세(1966생) → 20년형 가능
let [s,j]=await call({...base,ownerBirth:'19660101'});console.log(s,j.methodName,j.lumpUsed,j.imin,JSON.stringify(j.guarantee),calls.map(c=>c.pnsnPayMthdDvcd+'/'+c.payTermCd+'/'+(c.wdrwLmtSetpAmt||'-')).join(' '));
// 연소자 72세(1954생) → 20년형 대상 아님
[s,j]=await call({...base,ownerBirth:'19540101'});console.log(s,j.error||j.methodName);
// 10년형 72세 가능
[s,j]=await call({...base,payTerm:10,ownerBirth:'19540101'});console.log(s,j.methodName,j.guarantee&&j.guarantee.amount);
// 종신 기존 동작
[s,j]=await call({housePrc:500000000,lump:0,ownerBirth:'19540101'});console.log(s,j.methodName);
