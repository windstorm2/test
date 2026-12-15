import w from '../worker/worker.js';
// 같은 본번의 다른 부번에 7~12동이 있는 단지: 부번 없이 조회해 합치는지
const mk=(d,ji,pk)=>({dongNm:d,bun:'0123',ji,bldNm:'테스트아파트',mgmBldrgstPk:pk,mainAtchGbCd:'0',hhldCnt:'100'});
globalThis.fetch=async(u)=>{const p=new URL(u).searchParams;const noJi=!p.has('ji');
 const items=[...[1,2,3,4,5,6].map(i=>mk(i+'동','0001','a'+i)),...(noJi?[7,8,9,10,11,12].map(i=>mk(i+'동','0002','b'+i)):[])];
 return new Response(JSON.stringify({response:{header:{resultCode:'00'},body:{totalCount:items.length,items:{item:items}}}}));};
const env={DATA_GO_KR_KEY:'k'};
const r=await w.fetch(new Request('https://x.workers.dev/api/bld/dongs?admCd=2614010100&bun=0123&ji=0001&debug=1'),env);
const j=await r.json();console.log(r.status,j.dongs&&j.dongs.join(','),JSON.stringify(j.dongLot&&j.dongLot['12동']),j.error||'');
