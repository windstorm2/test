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
  set('col_recon', 'LOW'); set('col_costSelf', '낮음');
  // 사례 1: 배우자 없음 + 자녀 없음
  set('ownerBirth', '500101'); set('col_q1', 'N'); set('col_q2', 'N'); out.push(['배우자X 자녀X', res()]);
  // 사례 2: 배우자 있음 + 신청인만 자녀
  set('col_q1', 'Y'); set('spouseBirth', '550101'); set('col_q2', 'Y'); set('col_q3', 'N'); set('col_q5', 'N'); out.push(['부부, 신청인만 자녀', res()]);
  // 사례 3: 공동자녀
  set('col_q3', 'Y'); set('col_q4', 'N'); out.push(['공동자녀(선호 입력 전)', res()]);
  set('col_own', 'NOT_IMPORTANT'); set('col_rent', 'NONE'); out.push(['공동자녀', res()]);
  // 신탁 불가
  set('col_trustNA', 'Y'); out.push(['신탁불가', res()]); set('col_trustNA', 'N');
  // 최종선택 버튼 → 신청서 collateral_type
  d.querySelector('[data-col-pick="근저당권"]').click();
  set('col_recon', 'LOW'); $('col_ckNotice').checked = true; fire($('col_ckNotice'), 'change');
  out.push(['버튼 후 collateral_type=' + $('collateral_type').value, $('colPickMsg').textContent.slice(0, 80)]);
  out.forEach(o => console.log('-', o[0], '=>', o[1]));
  console.log('오류 수:', errs.length); errs.slice(0, 8).forEach(e => console.log(e));
  process.exit(0);
})();
