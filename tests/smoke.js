const { JSDOM, VirtualConsole } = require('jsdom');
const path = require('path');
const errs = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errs.push('jsdomError: ' + (e.detail && e.detail.message || e.message)));
vc.on('error', e => errs.push('console.error: ' + e));
(async () => {
  const dom = await JSDOM.fromFile(require('path').join(__dirname,'..','index.html'), {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { Object.defineProperty(w, 'localStorage', { value: { getItem() { return null; }, setItem() {}, removeItem() {} } }); w.fetch = () => Promise.reject(new Error('offline')); }
  });
  const w = dom.window, d = w.document;
  await new Promise(r => setTimeout(r, 1500));
  const $ = id => d.getElementById(id);
  const fire = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
  const set = (id, v) => { const e = $(id); e.value = v; fire(e, 'input'); fire(e, 'change'); };
  const res = () => $('colResult').textContent.replace(/\s+/g, ' ').slice(0, 130);
  console.log('초기 화면:', res());
  const out = [];
  // 사례 1: 배우자 없음 + 자녀 없음
  set('ownerBirth', '19500101');
  set('col_appChild', 'N'); out.push(['배우자X 자녀X', res()]);
  // 사례 2: 배우자 있음 + 신청인만 자녀
  set('spouseBirth', '19550101');
  set('col_appChild', 'Y'); set('col_spChild', 'N'); out.push(['부부, 신청인만 자녀', res()]);
  // 사례 3: 둘 다 자녀 + 모두 공동
  set('col_spChild', 'Y');
  out.push(['부부 둘 다 자녀(관계 미선택)', res()]);
  set('col_rel', '1'); out.push(['모두 공동자녀', res()]);
  // 사례 4: 무자녀 부부
  set('col_appChild', 'N'); set('col_spChild', 'N'); out.push(['무자녀 부부', res()]);
  // 신탁 불가
  set('col_trustNA', 'Y'); out.push(['신탁불가', res()]); set('col_trustNA', 'N');
  // 최종선택 버튼 → 신청서 collateral_type
  d.querySelector('[data-col-pick="근저당권"]').click();
  out.push(['버튼 후 collateral_type=' + $('collateral_type').value, $('colPickMsg').textContent.slice(0, 80)]);
  out.forEach(o => console.log('-', o[0], '=>', o[1]));
  console.log('오류 수:', errs.length); errs.slice(0, 8).forEach(e => console.log(e));
  process.exit(0);
})();
