import w from '../worker/worker.js';
const env={DATA_GO_KR_KEY:'k',LONGTERM_AVG_IR:'4.89',HP_GROWTH_RATE:'2.5'};
globalThis.fetch=async(u)=>new Response(JSON.stringify({header:{resultCode:'00'},body:{item:{monPmtAmt:'919980',lmaxAmt:'100000000'}}}));
const call=(e)=>w.fetch(new Request('https://x.workers.dev/api/pension',{method:'POST',body:JSON.stringify({housePrc:275000000,ownerBirth:'19540101',lump:0})}),e);
for (const e of [env,{...env,LONGTERM_AVG_IR:''},{DATA_GO_KR_KEY:'k'}]){const r=await call(e);const j=await r.json();console.log(r.status,JSON.stringify(j.guarantee||j).slice(0,200));}
const r2=await w.fetch(new Request('https://x.workers.dev/api/calc',{method:'POST',body:'{}'}),env);console.log('calc',r2.status);
