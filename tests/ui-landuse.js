// Step 2 도시계획·정비사업 카드 시험(jsdom, 가짜 응답). 실패하면 오류로 끝난다. 실행: node ui-landuse.js
const { JSDOM, VirtualConsole } = require('jsdom');
const assert = require('assert/strict');
const errs = [], vc = new VirtualConsole();
vc.on('jsdomError', e => errs.push(e.detail && e.detail.message || e.message));
const A = { roadAddr: '부산광역시 수영구 광안해변로 100', roadAddrPart1: '부산광역시 수영구 광안해변로 100', jibunAddr: '부산광역시 수영구 남천동 148-4', bdNm: '삼익비치타운', admCd: '2650010500', zipNo: '48305', bun: '0148', ji: '0004', platGbCd: '0' };
const L = (name, rel, kind) => ({ name, rel, kind, code: '' });
const LOT = { name: '남천2-3 <b>재건축</b>', step: '사업시행계획인가', phase: 'active', location: '남천동 148-4', match: 'lot', url: 'https://dynamice.busan.go.kr/home/BARA_0000000000084/main.do' };
const DONG = { name: '남천1 재건축', step: '이전고시', phase: 'done', location: '', match: 'dong', url: '' };
const res = (all, biz) => ({ pnu: '2650010500101480004', landUse: { status: 'ok', updated: '2026-12-06', all }, biz });
(async () => {
  let reply = () => ({}), calls = [];
  const dom = await JSDOM.fromFile(require('path').join(__dirname, '..', 'index.html'), {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'localStorage', { value: { getItem() { return null; }, setItem() {}, removeItem() {} } });
      w.fetch = u => { if (!u.includes('/api/landuse')) return Promise.reject(new Error('offline')); calls.push(u); const x = reply(u); return Promise.resolve({ status: x.error ? 404 : 200, ok: !x.error, json: () => Promise.resolve(x) }); };
    }
  });
  const w = dom.window, $ = id => w.document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(1500);
  const show = async x => { reply = () => x; w.startLanduse(A, true); await wait(20); return { t: $('landuseMsg').textContent, p: $('stLanduse').textContent, c: $('landuseMsg').firstChild.className }; };
  let s;
  reply = () => res([L('정비구역', '포함', 'redev')], { status: 'ok', items: [LOT, DONG] });
  w.pickAddr(A); await wait(50); s = $('landuseMsg').textContent;
  assert.match(s, /정비 관련 지정 확인: 정비구역\(포함\)/); assert.match(s, /사업시행계획인가/); assert.match(s, /같은 동의 정비사업 1건/); assert.match(s, /이전고시 \(완료\)/);
  assert.equal($('landuseMsg').querySelector('.lu-table b'), null); assert.match($('landuseMsg').innerHTML, /pnu=2650010500101480004/);
  console.log('통과 주소 선택만으로 조회, 지정+단계 표시, HTML 주입 막음');
  const n0 = calls.length; w.startLanduse(A); assert.equal(calls.length, n0); w.startLanduse(Object.assign({}, A, { ji: '0005' })); assert.equal(calls.length, n0 + 1); await wait(20);
  console.log('통과 같은 필지는 건너뛰고 다른 필지는 다시 조회');
  s = await show(res([L('정비구역', '포함', 'redev')], { status: 'ok', items: [] })); assert.match(s.t, /관할 구청에 확인/); assert.match(s.c, /warn/);
  s = await show(res([L('정비구역', '접함', 'redev')], { status: 'ok', items: [] })); assert.match(s.p, /지정 없음/); assert.match(s.t, /접해 있습니다/);
  s = await show(res([], { status: 'ok', items: [LOT] })); assert.match(s.t, /소규모 사업은 정비구역 지정 없이/); assert.match(s.c, /warn/);
  s = await show(res([], { status: 'ok', items: [DONG] })); assert.match(s.c, /info/); assert.match(s.t, /확정하는 결과는 아닙니다/);
  s = await show(res([], { status: 'fail', reason: 'X', items: [] })); assert.match(s.p, /사업 조회 실패/); assert($('luRetry'));
  s = await show(res([L('지구단위계획구역', '포함', 'related')], { status: 'na', items: [] })); assert.match(s.t, /부산만 지원/); assert.match(s.t, /함께 확인할 지정: 지구단위계획구역/);
  s = await show({ error: 'unknown api /api/landuse' }); assert.match(s.p, /확인 불가/); assert.match(s.t, /v6\.19 배포/); assert.match(s.c, /err/); assert.doesNotMatch(s.t, /지정이 없습니다/);
  assert.match($('landuseMsg').innerHTML, /pnu=2650010500101480004/);
  console.log('통과 판정 7가지 문구');
  let first; reply = u => u.includes('ji=0001') ? res([L('정비구역', '포함', 'redev')], { status: 'ok', items: [] }) : res([], { status: 'ok', items: [] });
  const of = w.fetch; w.fetch = u => u.includes('ji=0001') ? new Promise(r => { first = () => r(of(u)); }) : of(u);
  w.startLanduse(Object.assign({}, A, { ji: '0001' })); w.startLanduse(Object.assign({}, A, { ji: '0002' })); await wait(20); first(); await wait(20);
  assert.match($('stLanduse').textContent, /지정 없음/); console.log('통과 늦게 온 이전 주소 응답은 버림');
  assert.deepEqual(errs, []); console.log('모두 통과'); process.exit(0);
})().catch(e => { console.error('실패', e); process.exit(1); });
