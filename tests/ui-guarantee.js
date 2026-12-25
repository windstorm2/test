const { JSDOM, VirtualConsole } = require('jsdom');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));
(async()=>{
const dom=await JSDOM.fromFile(require('path').join(__dirname,'..','index.html'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,
 beforeParse(w){const st={};Object.defineProperty(w,'localStorage',{value:{getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=v},removeItem(){}}});w.fetch=()=>Promise.reject(new Error('offline'));}});
const w=dom.window,d=w.document;await new Promise(r=>setTimeout(r,1500));
const $=id=>d.getElementById(id);w.Element.prototype.scrollIntoView=function(){};
const fire=(e,t)=>e.dispatchEvent(new w.Event(t,{bubbles:true}));
$('ownerBirth').value='540101';$('housePrc').value='275000000';fire($('ownerBirth'),'input');
const r={status:'ok',method:'01',methodName:'종신지급',lump:0,lumpUsed:0,imax:280092500,housePrc:275000000,notes:[],rows:[{label:'정액형',first:919980,after:919980}],guarantee:{age:72,amount:854000000,amount120:1024000000,setAmount:567000000,tax:680400}};
w.eval('window.__r='+JSON.stringify(r));w.S.pensionRes=w.__r;w.S.pensionKey=w.colPensionKey();w.renderPension(w.__r);
console.log('입력 전:',$('summary').textContent.replace(/\s+/g,' '));console.log('chart:',$('gChart').textContent.slice(0,40));
$('gRate').value='4.5';fire($('gRate'),'input');$('col_growth').value='2.5';fire($('col_growth'),'input');
console.log('chart:',$('gChart').textContent.slice(0,80));
w.colRefresh();console.log('설정비용',$('col_costInfo').textContent);
if(!$('gChart').textContent.includes('누적금액')||/연소자-세/.test($('summary').textContent)){console.log('FAIL 그래프·연소자 나이');process.exit(1);}console.log('errors',errs.filter(e=>!/fonts/.test(e)));process.exit(0)})();
