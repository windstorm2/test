/* tests/collateral-v15.js — colEvalV15 판정 엔진 시험 (요건정의서 v1.5 9.5, 처리계획 2단계)
 * 실행: node tests/collateral-v15.js   (실패가 있으면 종료코드 1)
 * 엔진은 브라우저용(전역 var)이라 Function으로 읽어 온다. 빌드 도구·import/export는 쓰지 않는다.
 * 기대값은 요건정의서(6.2 표, 7.1 규칙, 9.5 T1~T22)를 읽고 엔진과 따로 옮긴 것이다.
 * 같은 해석 오류는 이 시험으로 잡히지 않으므로 6단계에서 별도 검토자가 요건과 코드를 대조해야 한다.
 */
var fs = require('fs'), path = require('path');
var SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'collateral-v15.js'), 'utf8');
var E = new Function(SRC + '\nreturn { colEvalV15: colEvalV15, colCost15: colCost15, COL15_CFG: COL15_CFG };')();
var ev = E.colEvalV15;

var pass = 0, fail = 0, combos = 0;
function ok(name, cond, extra) {
  if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); }
}
function eq(name, a, b) { var x = JSON.stringify(a), y = JSON.stringify(b); ok(name, x === y, x + ' != ' + y); }
function has(name, arr, id) { ok(name, arr.indexOf(id) >= 0, JSON.stringify(arr) + ' lacks ' + id); }
function lacks(name, arr, id) { ok(name, arr.indexOf(id) < 0, JSON.stringify(arr) + ' has ' + id); }
function section(id, fn) { try { fn(); } catch (e) { fail++; console.log('FAIL', id, 'exception', e && e.stack || e); } }

/* ---------- 입력 도우미 ---------- */
var FAM = {
  1: { q1: 'N', q2: 'N' },
  2: { q1: 'N', q2: 'Y', q5: 'Y' },
  3: { q1: 'N', q2: 'Y', q5: 'N' },
  4: { q1: 'Y', q2: 'N', q3: 'N' },
  5: { q1: 'Y', q2: 'Y', q3: 'N', q5: 'N' },
  6: { q1: 'Y', q2: 'N', q3: 'Y', q5: 'N' },
  7: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'N', q5: 'Y' },
  8: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'Y', q5: 'N' },
  9: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'N', q5: 'N' }
};
var GRADE = { 1: 'A', 2: 'A', 3: 'C', 4: 'A', 5: 'A', 6: 'A', 7: 'A', 8: 'B', 9: 'C' };
var AMT = { low: 300000000, mid: 600000000, high: 1000000000 };  // 비용 360,000 / 720,000 / 1,200,000 (감면 중)
function mk(caseId, o) {
  o = o || {};
  var i = {}, f = FAM[caseId], k;
  for (k in f) i[k] = f[k];
  i.trust_eligible = 'Y'; i.mortgage_eligible = 'Y'; i.ownership = 'SOLE';
  i.building = { approval_date: '2010-01-01' };
  i.pref = { own: 'NOT_IMPORTANT', rent: 'NONE', recon: 'LOW' };
  i.cost = { input_mode: 'AMOUNT', collateral_amount: AMT.low, self_class: null, adjusted_class: null, adjust_reason: null };
  i.selected_method = null; i.override_reason = null; i.override_note = null;
  i.as_of = '2026-12-23';
  for (k in o) {
    if (k === 'pref' || k === 'cost' || k === 'building') { for (var kk in o[k]) i[k][kk] = o[k][kk]; }
    else i[k] = o[k];
  }
  return i;
}
function isErr(r) { return r && r.status === 'ERROR' && r.code === 400; }

/* ---------- 9.5 T1~T22 ---------- */
var T2in = { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'Y', q5: 'N', trust_eligible: 'Y', mortgage_eligible: 'Y', ownership: 'SOLE',
  building: { approval_date: '1994-05-20' }, pref: { own: 'NOT_IMPORTANT', rent: 'NONE', recon: 'LOW' },
  cost: { input_mode: 'AMOUNT', collateral_amount: 360000000, self_class: null, adjusted_class: null, adjust_reason: null },
  selected_method: null, override_reason: null, override_note: null, as_of: '2026-12-23', timestamp: '2026-12-23T14:00:00+09:00' };

section('T1', function () {
  var r = ev(mk(1));
  eq('T1 case/grade', [r.case_id, r.grade, r.recommendation, r.basis], [1, 'A', 'TRUST_REQUIRED', 'GRADE']);
  eq('T1 N', r.disclosures, ['N1', 'N4', 'N9', 'N5']);
  eq('T1 R', r.reason_codes, ['R1', 'R10']);
  eq('T1 allowed', r.allowed_methods, ['신탁']);
});
section('T2', function () {
  var r = ev(T2in);
  eq('T2 status', [r.status, r.missing], ['OK', []]);
  eq('T2 case', [r.case_id, r.grade, r.recommendation, r.basis], [8, 'B', 'MORTGAGE_SELECTABLE', 'COST']);
  eq('T2 guide', r.display_guide, '신탁 우선 안내 / 저당권 선택 가능 (고지확인서 필수)');
  eq('T2 allowed', r.allowed_methods, ['저당권', '신탁']);
  eq('T2 recon', [r.recon, r.recon_source, r.recon_years], ['AGED', 'AUTO', 32]);
  eq('T2 cost', [r.cost_input_mode, r.cost_amount, r.cost_base_class, r.cost_class, r.cost_adjust_reason], ['AMOUNT', 432000, '낮음', '낮음', null]);
  eq('T2 tax', [r.cost_detail.registration_tax, r.cost_detail.education_tax, r.cost_detail.total_without_relief], [360000, 72000, 864000]);
  eq('T2 R', r.reason_codes, ['R5', 'R7', 'R10']);
  eq('T2 N', r.disclosures, ['N2', 'N4', 'N9', 'N6', 'N7-b', 'N7-c', 'N5']);
  eq('T2 G', r.counselor_notes, ['G1', 'G2']);
  eq('T2 confirm', [r.confirmation_required_for, r.confirmation_form, r.confirmation_required], [['저당권'], 'N2', null]);
  eq('T2 select', [r.selected_method, r.override, r.provisional], [null, null, false]);
  eq('T2 warnings', r.warnings, ['RECON_AUTO_UPGRADED', 'COST_RELIEF_SUNSET']);
  eq('T2 meta', [r.rule_version, r.timestamp], ['1.5', '2026-12-23T14:00:00+09:00']);
  eq('T2 snapshot', r.input_snapshot, JSON.parse(JSON.stringify(T2in)));
});
section('T3-T4', function () {
  var i3 = JSON.parse(JSON.stringify(T2in)); i3.as_of = '2028-01-01';
  var r3 = ev(i3);
  eq('T3', [r3.cost_amount, r3.cost_class, r3.recommendation], [864000, '보통', 'TRUST_RECOMMENDED']);
  eq('T3 relief', [r3.cost_detail.relief_applied], [false]);
  var i4 = JSON.parse(JSON.stringify(i3)); i4.q4 = 'N';
  var r4 = ev(i4);
  eq('T4', [r4.grade, r4.cost_amount, r4.cost_class, r4.recommendation], ['C', 864000, '보통', 'MORTGAGE_RECOMMENDED']);
});
section('T5-T8', function () {
  var r;
  r = ev(mk(8, { cost: { collateral_amount: 416670000 } }));
  eq('T5', [r.cost_amount, r.cost_class, r.recommendation], [500000, '낮음', 'MORTGAGE_SELECTABLE']);
  r = ev(mk(8, { cost: { collateral_amount: 416680000 } }));
  eq('T6', [r.cost_amount, r.cost_class, r.recommendation], [500010, '보통', 'TRUST_RECOMMENDED']);
  r = ev(mk(9, { cost: { collateral_amount: 833340000 } }));
  eq('T7', [r.cost_amount, r.cost_class, r.recommendation], [1000000, '보통', 'MORTGAGE_RECOMMENDED']);
  r = ev(mk(9, { cost: { collateral_amount: 833350000 } }));
  eq('T8', [r.cost_amount, r.cost_class, r.recommendation], [1000020, '높음', 'TRUST_RECOMMENDED']);
});
section('T9-T11', function () {
  var r = ev(mk(8, { pref: { own: 'IMPORTANT', rent: 'DEPOSIT' } }));
  eq('T9', [r.recommendation, r.basis], ['TRUST_RECOMMENDED', 'DECISIVE']);
  has('T9 R12', r.reason_codes, 'R12'); has('T9 N8-a', r.disclosures, 'N8-a'); has('T9 N8-b', r.disclosures, 'N8-b');
  r = ev(mk(9, { pref: { recon: 'PLANNED' }, cost: { collateral_amount: AMT.high } }));
  eq('T10', [r.recommendation, r.basis], ['MORTGAGE_RECOMMENDED', 'DECISIVE']);
  has('T10 R11', r.reason_codes, 'R11'); has('T10 N6', r.disclosures, 'N6'); has('T10 N7-c', r.disclosures, 'N7-c');
  r = ev(mk(8, { pref: { rent: 'DEPOSIT', recon: 'PLANNED' } }));
  eq('T11', [r.recommendation, r.basis], ['MORTGAGE_SELECTABLE', 'COST']);
  has('T11 warn', r.warnings, 'PREF_CONFLICT_RENT_RECON'); has('T11 G4', r.counselor_notes, 'G4');
  ['N7-a', 'N7-c', 'N8-a', 'N8-b'].forEach(function (n) { has('T11 ' + n, r.disclosures, n); });
});
section('T12-T14', function () {
  var noCost = { cost: { input_mode: null, collateral_amount: null }, pref: { own: null, rent: null } };
  var o = JSON.parse(JSON.stringify(noCost)); o.trust_eligible = 'N';
  var r = ev(mk(5, o));
  eq('T12', [r.status, r.recommendation, r.basis, r.confirmation_form, r.confirmation_required_for], ['OK', 'MORTGAGE_ONLY', 'ELIGIBILITY', 'N1-S', ['저당권']]);
  has('T12 N1-S', r.disclosures, 'N1-S'); has('T12 R9', r.reason_codes, 'R9'); eq('T12 비용 불필요', r.missing, []);
  o = JSON.parse(JSON.stringify(noCost)); o.mortgage_eligible = 'N';
  r = ev(mk(8, o));
  eq('T13', [r.status, r.recommendation, r.allowed_methods], ['OK', 'TRUST_ONLY', ['신탁']]);
  has('T13 N4', r.disclosures, 'N4'); has('T13 N9', r.disclosures, 'N9'); lacks('T13 N2', r.disclosures, 'N2');
  r = ev(mk(8, { trust_eligible: 'N', mortgage_eligible: 'N' }));
  eq('T14', [r.status, r.recommendation, r.allowed_methods], ['MANUAL_REVIEW', null, []]);
});
section('T15-T18', function () {
  var r = ev(mk(1, { q2: 'UNKNOWN' }));
  eq('T15', [r.grade, r.provisional, r.recommendation], ['A', true, 'TRUST_REQUIRED']);
  has('T15 warn', r.warnings, 'PROVISIONAL_UNKNOWN'); ok('T15 표기', r.display_guide.indexOf('잠정') === 0, r.display_guide);
  r = ev(mk(1, { q1: undefined, q2: undefined }));
  eq('T16', [r.status, r.missing, r.recommendation], ['NEED_INPUT', ['q1'], null]);
  r = ev(mk(1, { q3: 'Y' }));
  eq('T17', [r.status, r.grade], ['OK', 'A']); has('T17 warn', r.warnings, 'INACTIVE_INPUT_IGNORED');
  r = ev(mk(9, { building: { approval_date: '1990-01-01' }, pref: { recon: 'LOW' } }));
  eq('T18', [r.recon, r.recon_source], ['AGED', 'AUTO']);
  has('T18 warn', r.warnings, 'RECON_AUTO_UPGRADED'); has('T18 N7-b', r.disclosures, 'N7-b'); has('T18 N7-c', r.disclosures, 'N7-c');
});
section('T19', function () {
  var base = { collateral_amount: AMT.mid };
  var r = ev(mk(8, { cost: { collateral_amount: AMT.mid, adjusted_class: '낮음', adjust_reason: 'ADJ_COST_BURDEN' } }));
  ok('T19a 하향 400', isErr(r), JSON.stringify(r.status));
  r = ev(mk(8, { cost: { collateral_amount: AMT.mid, adjusted_class: '높음' } }));
  ok('T19b 사유 없음 400', isErr(r));
  r = ev(mk(8, { cost: { collateral_amount: AMT.mid, adjusted_class: '높음', adjust_reason: 'ADJ_COST_BURDEN' } }));
  eq('T19c 상향', [r.status, r.cost_base_class, r.cost_class, r.cost_adjust_reason, r.cost_amount, r.recommendation], ['OK', '보통', '높음', 'ADJ_COST_BURDEN', 720000, 'TRUST_RECOMMENDED']);
  has('T19c warn', r.warnings, 'COST_ADJUSTED');
  r = ev(mk(8, { cost: { collateral_amount: AMT.mid, adjusted_class: '보통' } }));
  eq('T19d 같은 분류', r.status, 'OK'); lacks('T19d warn', r.warnings, 'COST_ADJUSTED');
  r = ev(mk(8, { cost: { input_mode: 'SELF', collateral_amount: null, self_class: '낮음', adjusted_class: '높음', adjust_reason: 'ADJ_COST_BURDEN' } }));
  ok('T19e SELF 조정 400', isErr(r));
  r = ev(mk(9, { cost: { input_mode: 'SELF', collateral_amount: null, self_class: '높음' } }));
  eq('T19f SELF', [r.status, r.cost_amount, r.cost_class, r.recommendation], ['OK', null, '높음', 'TRUST_RECOMMENDED']);
  lacks('T19f 감면경고 없음', r.warnings, 'COST_RELIEF_SUNSET');
  ok('T19g 사유 값 오류 400', isErr(ev(mk(8, { cost: { collateral_amount: AMT.mid, adjusted_class: '높음', adjust_reason: 'X' } }))));
});
section('T20-T22', function () {
  var r = ev(mk(1, { selected_method: '저당권' }));
  eq('T20', [r.grade, r.status], ['A', 'OK']); has('T20 warn', r.warnings, 'SELECTED_METHOD_NOT_ALLOWED');
  r = ev(mk(9, { selected_method: '신탁' }));
  eq('T21', [r.recommendation, r.status, r.missing], ['MORTGAGE_RECOMMENDED', 'NEED_INPUT', ['override_reason']]);
  r = ev(mk(1, { pref: { recon: 'PLANNED' } }));
  eq('T22', [r.recommendation], ['TRUST_REQUIRED']);
  has('T22 warn', r.warnings, 'A_RECON_CONFLICT'); has('T22 G3', r.counselor_notes, 'G3'); has('T22 N7-a', r.disclosures, 'N7-a');
});

/* ---------- 선택·전환(8절) ---------- */
section('선택', function () {
  var r = ev(mk(9, { selected_method: '신탁', override_reason: 'OVR_SPOUSE' }));
  eq('전환 OK', [r.status, r.override], ['OK', { from: '저당권', to: '신탁', reason: 'OVR_SPOUSE', note: null }]);
  r = ev(mk(9, { selected_method: '신탁', override_reason: 'OVR_OTHER' }));
  eq('OVR_OTHER 메모 없음', [r.status, r.missing], ['NEED_INPUT', ['override_note']]);
  r = ev(mk(9, { selected_method: '신탁', override_reason: 'OVR_OTHER', override_note: '기타 사유' }));
  eq('OVR_OTHER 메모 있음', [r.status, r.override && r.override.note], ['OK', '기타 사유']);
  r = ev(mk(9, { selected_method: '저당권' }));
  eq('권장과 같음', [r.status, r.override], ['OK', null]);
  r = ev(mk(8, { selected_method: '저당권' }));
  eq('B 선택가능 → 저당권', [r.recommendation, r.status, r.override, r.confirmation_required], ['MORTGAGE_SELECTABLE', 'OK', null, true]);
  r = ev(mk(8, { selected_method: '신탁' }));
  eq('B 선택가능 → 신탁', [r.status, r.override, r.confirmation_required], ['OK', null, false]);
  r = ev(mk(8, { cost: { collateral_amount: AMT.high }, selected_method: '저당권' }));
  eq('B 신탁권장 → 저당권(사유 없음)', [r.recommendation, r.status, r.missing, r.confirmation_required], ['TRUST_RECOMMENDED', 'NEED_INPUT', ['override_reason'], true]);
  r = ev(mk(8, { cost: { collateral_amount: AMT.high }, selected_method: '저당권', override_reason: 'OVR_GENERATION' }));
  eq('B 신탁권장 → 저당권(사유)', [r.status, r.override.from, r.override.to], ['OK', '신탁', '저당권']);
  r = ev(mk(1, { selected_method: '저당권', override_reason: 'OVR_GENERATION' }));
  has('A 세대이음 차단', r.warnings, 'A_GENERATION_BLOCKED'); has('A 선택불가', r.warnings, 'SELECTED_METHOD_NOT_ALLOWED');
  eq('A 선택불가 → 전환 기록 없음', r.override, null);
  r = ev(mk(8, { mortgage_eligible: 'N', selected_method: '저당권' }));
  has('TRUST_ONLY → 저당권 불가', r.warnings, 'SELECTED_METHOD_NOT_ALLOWED');
  r = ev(mk(5, { trust_eligible: 'N', selected_method: '신탁' }));
  has('MORTGAGE_ONLY → 신탁 불가', r.warnings, 'SELECTED_METHOD_NOT_ALLOWED');
  r = ev(mk(5, { trust_eligible: 'N', selected_method: '저당권' }));
  eq('A MORTGAGE_ONLY → 저당권', [r.confirmation_form, r.confirmation_required], ['N1-S', true]);
});

/* ---------- 입력 필요·UNKNOWN·소유·재건축 ---------- */
section('입력필요', function () {
  var r = ev(mk(1, { q1: 'UNKNOWN' }));
  eq('q1 UNKNOWN', [r.status, r.missing], ['NEED_INPUT', ['q1']]);
  ok('표기에 missing', r.display_guide.indexOf('q1') >= 0, r.display_guide);
  r = ev(mk(1, { q2: undefined }));
  eq('q2 누락', [r.status, r.missing], ['NEED_INPUT', ['q2']]);
  r = ev({ q1: 'Y', q2: 'Y', as_of: '2026-12-23' });
  eq('q3·q5 누락', [r.status, r.missing], ['NEED_INPUT', ['q3', 'q5']]);
  r = ev(mk(8, { q4: undefined }));
  eq('q4 누락', [r.status, r.missing], ['NEED_INPUT', ['q4']]);
  r = ev(mk(9, { pref: { own: null, rent: null }, cost: { collateral_amount: null } }));
  eq('B·C 선호·비용 누락', [r.status, r.missing, r.recommendation], ['NEED_INPUT', ['pref.own', 'pref.rent', 'cost'], null]);
  r = ev(mk(1, { pref: { own: null, rent: null }, cost: { collateral_amount: null } }));
  eq('A는 선호·비용 불필요', r.status, 'OK');
  r = ev(mk(9, { building: { approval_date: null }, pref: { recon: null } }));
  eq('재건축 정보 없음', [r.status, r.missing], ['NEED_INPUT', ['pref.recon']]);
  has('재건축 정보 없음 경고', r.warnings, 'RECON_AUTO_UNAVAILABLE');
  r = ev(mk(9, { building: { approval_date: null }, pref: { recon: 'AGED' } }));
  eq('상담원 값 사용', [r.status, r.recon, r.recon_source, r.recon_years], ['OK', 'AGED', 'COUNSELOR', null]);
  has('상담원 값 경고', r.warnings, 'RECON_AUTO_UNAVAILABLE');
  r = ev(mk(9, { building: { approval_date: null }, pref: { recon: 'PLANNED' } }));
  eq('PLANNED는 사용승인일 없이도', [r.status, r.recon], ['OK', 'PLANNED']);
});
section('UNKNOWN', function () {
  var r = ev(mk(9, { q4: 'UNKNOWN' }));
  eq('q4 UNKNOWN → B', [r.grade, r.case_id, r.provisional], ['B', 8, true]);
  r = ev(mk(9, { q5: 'UNKNOWN' }));
  eq('q5 UNKNOWN → A', [r.grade, r.provisional], ['A', true]); has('q5 R3', r.reason_codes, 'R3');
  r = ev(mk(9, { q3: 'UNKNOWN', q4: undefined }));
  eq('q3 UNKNOWN → A', [r.grade, r.case_id, r.provisional], ['A', 5, true]); has('q3 R2', r.reason_codes, 'R2');
  r = ev(mk(9, { q2: 'UNKNOWN', q4: undefined }));
  eq('q1=Y q2 UNKNOWN → A', [r.grade, r.provisional], ['A', true]); has('q2 R1', r.reason_codes, 'R1');
  r = ev(mk(9));
  eq('UNKNOWN 없으면 확정', [r.provisional], [false]); ok('표기에 잠정 없음', r.display_guide.indexOf('잠정') < 0);
});
section('소유·경고', function () {
  var r = ev(mk(9, { ownership: null }));
  has('OWNERSHIP_MISSING', r.warnings, 'OWNERSHIP_MISSING'); has('G1 미입력', r.counselor_notes, 'G1');
  r = ev(mk(1, { ownership: null }));
  lacks('q1=N은 소유 경고 없음', r.warnings, 'OWNERSHIP_MISSING'); lacks('q1=N G1 없음', r.counselor_notes, 'G1');
  r = ev(mk(9, { ownership: 'OTHER' }));
  has('OUT_OF_SCOPE', r.warnings, 'OWNERSHIP_OUT_OF_SCOPE'); eq('OTHER 판정은 계속', r.status, 'OK');
  r = ev(mk(9, { ownership: 'JOINT' }));
  has('G7', r.counselor_notes, 'G7'); lacks('JOINT G1 없음', r.counselor_notes, 'G1');
  r = ev(mk(9, { pref: { rent: 'MONTHLY' } }));
  eq('N8-c 한 번', r.disclosures.filter(function (x) { return x === 'N8-c'; }).length, 1);
  r = ev(mk(5, { trust_eligible: 'N', pref: { rent: 'DEPOSIT' } }));
  has('MORTGAGE_ONLY_RENT', r.warnings, 'MORTGAGE_ONLY_RENT'); has('G6', r.counselor_notes, 'G6'); has('N8-b', r.disclosures, 'N8-b'); lacks('N8-a 없음', r.disclosures, 'N8-a');
  r = ev(mk(8, { mortgage_eligible: 'N', pref: { recon: 'PLANNED' } }));
  has('TRUST_ONLY_RECON', r.warnings, 'TRUST_ONLY_RECON'); has('G5', r.counselor_notes, 'G5'); has('N7-a', r.disclosures, 'N7-a');
  r = ev(mk(5, { trust_eligible: 'N', pref: { recon: 'PLANNED' } }));
  lacks('저당권만이면 A_RECON_CONFLICT 없음', r.warnings, 'A_RECON_CONFLICT');
  r = ev(mk(9));
  has('감면 안내', r.warnings, 'COST_RELIEF_SUNSET');
  r = ev(mk(3));
  has('N3-B', r.disclosures, 'N3-B'); lacks('q1=N N3 없음', r.disclosures, 'N3');
  r = ev(mk(9));
  has('N3', r.disclosures, 'N3'); lacks('q1=Y N3-B 없음', r.disclosures, 'N3-B');
  var tg = ev(mk(9));
  eq('표기 C 신탁권장', ev(mk(9, { cost: { collateral_amount: AMT.high } })).display_guide, '신탁 권장 / 저당권 선택 가능 (B등급: 저당권 선택 시 고지확인서)');
  eq('표기 C 저당권권장', tg.display_guide, '저당권 권장 / 신탁 선택 가능');
  eq('표기 TRUST_ONLY', ev(mk(8, { mortgage_eligible: 'N' })).display_guide, '신탁방식만 가능 (저당권 이용 불가 조건)');
  eq('표기 MORTGAGE_ONLY', ev(mk(9, { trust_eligible: 'N' })).display_guide, '저당권방식만 가능 (신탁 이용 불가 주택)');
  eq('표기 MANUAL', ev(mk(9, { trust_eligible: 'N', mortgage_eligible: 'N' })).display_guide, '두 방식 모두 이용 불가 — 수기 심사');
  ok('잠정 표기 + 권장', ev(mk(9, { q4: 'UNKNOWN' })).display_guide.indexOf('잠정 — 서류 확인 후 재판정 / ') === 0);
});
section('timestamp', function () {
  eq('timestamp 없으면 null', ev(mk(1)).timestamp, null);
  eq('timestamp 그대로', ev(mk(1, { timestamp: '2026-12-23T14:00:00+09:00' })).timestamp, '2026-12-23T14:00:00+09:00');
});

/* ---------- 400 오류 ---------- */
section('400', function () {
  [null, undefined, 'x', 5].forEach(function (v, k) { ok('입력 형식 ' + k, isErr(ev(v))); });
  ok('as_of 없음', isErr(ev(mk(1, { as_of: undefined }))));
  ok('as_of 형식', isErr(ev(mk(1, { as_of: '2026/12/23' }))));
  ok('as_of 없는 날짜', isErr(ev(mk(1, { as_of: '2026-02-30' }))));
  ok('q1 값', isErr(ev(mk(1, { q1: 'X' }))));
  ok('q5 값', isErr(ev(mk(9, { q5: 'maybe' }))));
  ok('trust_eligible 값', isErr(ev(mk(1, { trust_eligible: 'maybe' }))));
  ok('ownership 값', isErr(ev(mk(1, { ownership: 'ALL' }))));
  ok('pref.own 값', isErr(ev(mk(9, { pref: { own: 'x' } }))));
  ok('pref.rent 값', isErr(ev(mk(9, { pref: { rent: 'x' } }))));
  ok('pref.recon 값', isErr(ev(mk(9, { pref: { recon: 'x' } }))));
  ok('selected_method 값', isErr(ev(mk(9, { selected_method: '둘다' }))));
  ok('override_reason 값', isErr(ev(mk(9, { override_reason: 'OVR_X' }))));
  ok('설정금액 0', isErr(ev(mk(9, { cost: { collateral_amount: 0 } }))));
  ok('설정금액 음수', isErr(ev(mk(9, { cost: { collateral_amount: -1 } }))));
  ok('설정금액 소수', isErr(ev(mk(9, { cost: { collateral_amount: 1.5 } }))));
  ok('설정금액 문자', isErr(ev(mk(9, { cost: { collateral_amount: '300000000' } }))));
  ok('input_mode 값', isErr(ev(mk(9, { cost: { input_mode: 'X' } }))));
  ok('사용승인일 형식', isErr(ev(mk(9, { building: { approval_date: '1994.05.20' } }))));
  ok('사용승인일이 기준일보다 늦음', isErr(ev(mk(9, { building: { approval_date: '2027-01-01' } }))));
  ok('오류에도 A등급 경로 검증', isErr(ev(mk(1, { cost: { collateral_amount: -5 } }))));
  var r = ev(mk(1, { as_of: undefined }));
  ok('오류 객체 구조', Array.isArray(r.errors) && r.errors[0].field === 'as_of' && r.rule_version === '1.5');
});

/* ---------- 경계값: 비용·날짜 ---------- */
section('경계', function () {
  var c = E.colCost15;
  eq('376,000,000 검산', [c(376000000, '2026-12-23').registration_tax, c(376000000, '2026-12-23').education_tax, c(376000000, '2026-12-23').total, c(376000000, '2026-12-23').cost_class], [376000, 75200, 451200, '낮음']);
  eq('감면 종료일 당일', [c(360000000, '2027-12-31').relief_applied, c(360000000, '2027-12-31').total], [true, 432000]);
  eq('감면 종료 다음 날', [c(360000000, '2028-01-01').relief_applied, c(360000000, '2028-01-01').total], [false, 864000]);
  eq('10원 절사', c(1, '2026-12-23').total, 0);
  eq('경계 500,000/500,010', [c(416670000, '2026-12-23').cost_class, c(416680000, '2026-12-23').cost_class], ['낮음', '보통']);
  eq('경계 1,000,000/1,000,020', [c(833340000, '2026-12-23').cost_class, c(833350000, '2026-12-23').cost_class], ['보통', '높음']);
  var rc = function (appr, asOf) { return ev(mk(9, { as_of: asOf, building: { approval_date: appr }, pref: { recon: null } })); };
  eq('정확히 30년', [rc('1996-12-23', '2026-12-23').recon, rc('1996-12-23', '2026-12-23').recon_years], ['AGED', 30]);
  eq('30년 하루 전', [rc('1996-12-24', '2026-12-23').recon, rc('1996-12-24', '2026-12-23').recon_years], ['LOW', 29]);
  eq('윤일 승인, 윤년 기준일', [rc('1996-02-29', '2026-02-28').recon_years, rc('1996-02-29', '2026-03-01').recon_years], [29, 30]);
  eq('윤일 기준일', [rc('1998-02-28', '2028-02-29').recon, rc('1998-03-01', '2028-02-29').recon], ['AGED', 'LOW']);
  ok('없는 윤일', isErr(rc('1998-02-29', '2028-02-29')));
  eq('승인일=기준일', [rc('2026-12-23', '2026-12-23').status, rc('2026-12-23', '2026-12-23').recon_years], ['OK', 0]);
  eq('감면 경계에서 분류 유지', [ev(mk(8, { as_of: '2027-12-31', cost: { collateral_amount: 416670000 } })).cost_class, ev(mk(8, { as_of: '2028-01-01', cost: { collateral_amount: 416670000 } })).cost_class], ['낮음', '보통']);
  eq('감면 종료 후 같은 금액', [ev(mk(8, { as_of: '2028-01-01', cost: { collateral_amount: 416670000 } })).cost_amount], [1000000]);
});
section('비용 전수', function () {
  function refCost(a, relief) {
    var A = BigInt(a), pct = relief ? 50n : 0n;
    var reg = (A * 2n * (100n - pct)) / 100000n; reg = reg - (reg % 10n);
    var edu = (reg * 20n) / 100n; edu = edu - (edu % 10n);
    return [Number(reg), Number(edu), Number(reg + edu)];
  }
  var s = 12345, n = 0, bad = 0, amounts = [1, 9, 10, 499, 500, 5000, 416670000, 416680000, 833340000, 833350000, 1e9, 9999999999, 1e12];
  for (var k = 0; k < 3000; k++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; amounts.push(1 + (s % 4000000000)); }
  amounts.forEach(function (a) {
    [['2026-12-23', true], ['2027-12-31', true], ['2028-01-01', false]].forEach(function (p) {
      var r = E.colCost15(a, p[0]), x = refCost(a, p[1]); n++;
      if (r.registration_tax !== x[0] || r.education_tax !== x[1] || r.total !== x[2]) { bad++; if (bad < 5) console.log('비용 불일치', a, p[0], r.total, x[2]); }
    });
  });
  ok('비용 ' + n + '건을 BigInt 기준값과 대조', bad === 0, bad + '건 불일치');
});

/* ---------- 전수: 가족 9 × 제도 4 (+선호 조합), 6.2 표, 7.1 고지 ---------- */
var INST = { both: {}, mortN: { mortgage_eligible: 'N' }, trustN: { trust_eligible: 'N' }, bothN: { trust_eligible: 'N', mortgage_eligible: 'N' } };
var RENTS = ['NONE', 'MONTHLY', 'DEPOSIT'], RECONS = ['LOW', 'AGED', 'PLANNED'], COSTS = ['low', 'mid', 'high'], OWNS = ['NOT_IMPORTANT', 'IMPORTANT'];
function build(c, inst, own, rent, recon, cost, ownership) {
  var o = { ownership: ownership,
    pref: { own: own, rent: rent, recon: recon === 'PLANNED' ? 'PLANNED' : null },
    building: { approval_date: recon === 'AGED' ? '1990-01-01' : '2010-01-01' },
    cost: { collateral_amount: AMT[cost] } };
  for (var k in INST[inst]) o[k] = INST[inst][k];
  return mk(c, o);
}
var ALLN = ['N1', 'N1-S', 'N2', 'N3', 'N3-B', 'N4', 'N5', 'N6', 'N7-a', 'N7-b', 'N7-c', 'N8-a', 'N8-b', 'N8-c', 'N9'];
var ALLG = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
var cov = { N: {}, G: {}, W: {}, R: {}, REC: {} };

section('전수 36경로', function () {
  var wantRec = { A: 'TRUST_REQUIRED' };
  for (var c = 1; c <= 9; c++) {
    ['both', 'mortN', 'trustN', 'bothN'].forEach(function (inst) {
      var r = ev(build(c, inst, 'NOT_IMPORTANT', 'NONE', 'LOW', 'low', 'SOLE')); combos++;
      var tag = '가족' + c + '/' + inst;
      eq(tag + ' 케이스·등급', [r.case_id, r.grade], [c, GRADE[c]]);
      if (inst === 'bothN') eq(tag + ' 수기', [r.status, r.recommendation], ['MANUAL_REVIEW', null]);
      else if (inst === 'mortN') eq(tag, [r.status, r.recommendation, r.basis], ['OK', 'TRUST_ONLY', 'ELIGIBILITY']);
      else if (inst === 'trustN') eq(tag, [r.status, r.recommendation, r.basis], ['OK', 'MORTGAGE_ONLY', 'ELIGIBILITY']);
      else if (GRADE[c] === 'A') eq(tag, [r.status, r.recommendation, r.basis], ['OK', 'TRUST_REQUIRED', 'GRADE']);
      else eq(tag, [r.status, r.basis], ['OK', 'COST']);
    });
  }
});

section('B·C 54조합 × 6.2 표', function () {
  // 열: 0=명의 중요, 1=명의 무관·낮음, 2=명의 무관·보통, 3=명의 무관·높음
  var TB = { T: ['TR', 'TR', 'TR', 'TR'], M: ['MS', 'MS', 'MS', 'MS'], N: ['MS', 'MS', 'TR', 'TR'], X: ['MS', 'MS', 'TR', 'TR'] };
  var TC = { T: ['TR', 'TR', 'TR', 'TR'], M: ['MR', 'MR', 'MR', 'MR'], N: ['MR', 'MR', 'MR', 'TR'], X: ['MR', 'MR', 'MR', 'TR'] };
  var NAME = { TR: 'TRUST_RECOMMENDED', MS: 'MORTGAGE_SELECTABLE', MR: 'MORTGAGE_RECOMMENDED' };
  var n = 0;
  [[8, TB], [9, TC]].forEach(function (g) {
    RENTS.forEach(function (rent) { RECONS.forEach(function (recon) { OWNS.forEach(function (own) { COSTS.forEach(function (cost, ci) {
      var dT = rent === 'DEPOSIT', dM = recon === 'PLANNED';
      var row = dT && dM ? 'X' : dT ? 'T' : dM ? 'M' : 'N';
      var col = own === 'IMPORTANT' ? 0 : ci + 1;
      var r = ev(build(g[0], 'both', own, rent, recon, cost, 'SOLE')); n++; combos++;
      var tag = '표 ' + GRADE[g[0]] + '/' + rent + '/' + recon + '/' + own + '/' + cost;
      eq(tag, r.recommendation, NAME[g[1][row][col]]);
      eq(tag + ' basis', r.basis, (dT !== dM) ? 'DECISIVE' : own === 'IMPORTANT' ? 'OWN' : 'COST');
      eq(tag + ' 상충경고', r.warnings.indexOf('PREF_CONFLICT_RENT_RECON') >= 0, row === 'X');
    }); }); }); });
  });
  eq('B·C 조합 수', n, 108);
});

section('7.1 고지·유의사항·경고·확인서 전수', function () {
  var n = 0;
  for (var c = 1; c <= 9; c++) { Object.keys(INST).forEach(function (inst) { RENTS.forEach(function (rent) { RECONS.forEach(function (recon) {
    OWNS.forEach(function (own) { ['SOLE', 'JOINT', null].forEach(function (ownership) { COSTS.forEach(function (cost) {
      var input = build(c, inst, own, rent, recon, cost, ownership);
      var r = ev(input); n++; combos++;
      var tag = '가족' + c + '/' + inst + '/' + rent + '/' + recon + '/' + own + '/' + cost + '/' + ownership;
      var g = GRADE[c], q1 = FAM[c].q1;
      if (inst === 'bothN') { eq(tag + ' 수기', [r.status, r.allowed_methods], ['MANUAL_REVIEW', []]); return; }
      var trustOk = (inst === 'both' || inst === 'mortN'), mortOk = (inst === 'both' || inst === 'trustN');
      var allowed = !mortOk ? ['신탁'] : !trustOk ? ['저당권'] : g === 'A' ? ['신탁'] : ['저당권', '신탁'];
      var hasT = allowed.indexOf('신탁') >= 0, hasM = allowed.indexOf('저당권') >= 0;
      ok(tag + ' status', r.status === 'OK', r.status + ' ' + JSON.stringify(r.missing));
      eq(tag + ' allowed', r.allowed_methods, allowed);
      /* 고지: 집합 일치 */
      var famN = g === 'A' ? (hasT ? 'N1' : 'N1-S') : g === 'B' ? (hasM ? 'N2' : null) : (hasM ? (q1 === 'Y' ? 'N3' : 'N3-B') : null);
      var wantN = { 'N5': true };
      if (famN) wantN[famN] = true;
      if (hasT) { wantN['N4'] = true; wantN['N9'] = true; }
      if (hasM) wantN['N6'] = true;
      if (recon === 'PLANNED' && hasT) wantN['N7-a'] = true;
      if (recon === 'AGED' && hasT) wantN['N7-b'] = true;
      if ((recon === 'PLANNED' || recon === 'AGED') && hasM) wantN['N7-c'] = true;
      if (rent === 'DEPOSIT' && hasT) wantN['N8-a'] = true;
      if (rent === 'DEPOSIT' && hasM) wantN['N8-b'] = true;
      if (rent === 'MONTHLY') wantN['N8-c'] = true;
      ALLN.forEach(function (id) { if ((r.disclosures.indexOf(id) >= 0) !== !!wantN[id]) ok(tag + ' 고지 ' + id, false, JSON.stringify(r.disclosures)); else pass++; });
      ok(tag + ' N5 마지막·중복 없음', r.disclosures[r.disclosures.length - 1] === 'N5' && r.disclosures.length === Object.keys(wantN).length, JSON.stringify(r.disclosures));
      r.disclosures.forEach(function (id) { cov.N[id] = 1; });
      /* 사유 */
      eq(tag + ' R10', r.reason_codes.indexOf('R10') >= 0, hasT);
      eq(tag + ' R9', r.reason_codes.indexOf('R9') >= 0, !(trustOk && mortOk));
      r.reason_codes.forEach(function (id) { cov.R[id] = 1; });
      /* 경고 */
      var rec = r.recommendation; cov.REC[rec] = 1;
      var wantW = {
        A_RECON_CONFLICT: g === 'A' && recon === 'PLANNED' && hasT && !hasM,
        TRUST_ONLY_RECON: rec === 'TRUST_ONLY' && recon === 'PLANNED',
        MORTGAGE_ONLY_RENT: rec === 'MORTGAGE_ONLY' && rent === 'DEPOSIT',
        PREF_CONFLICT_RENT_RECON: trustOk && mortOk && g !== 'A' && rent === 'DEPOSIT' && recon === 'PLANNED',
        OWNERSHIP_MISSING: q1 === 'Y' && ownership === null,
        COST_RELIEF_SUNSET: true
      };
      Object.keys(wantW).forEach(function (w) { eq(tag + ' 경고 ' + w, r.warnings.indexOf(w) >= 0, wantW[w]); });
      r.warnings.forEach(function (w) { cov.W[w] = 1; });
      /* 상담원 유의사항 */
      var wantG = {
        G1: q1 === 'Y' && (ownership === 'SOLE' || ownership === null),
        G2: q1 === 'Y' && hasM,
        G3: wantW.A_RECON_CONFLICT, G4: wantW.PREF_CONFLICT_RENT_RECON, G5: wantW.TRUST_ONLY_RECON, G6: wantW.MORTGAGE_ONLY_RENT,
        G7: q1 === 'Y' && ownership === 'JOINT'
      };
      ALLG.forEach(function (id) { eq(tag + ' ' + id, r.counselor_notes.indexOf(id) >= 0, wantG[id]); });
      r.counselor_notes.forEach(function (id) { cov.G[id] = 1; });
      /* 확인서 */
      var form = (g === 'A' && rec === 'MORTGAGE_ONLY') ? 'N1-S' : (g === 'B' && hasM) ? 'N2' : null;
      eq(tag + ' 확인서', [r.confirmation_form, r.confirmation_required_for], [form, form ? ['저당권'] : []]);
      /* 선택 불가 방식 */
      ['저당권', '신탁'].forEach(function (m) {
        var rr = ev(mk(c, { selected_method: m, trust_eligible: input.trust_eligible, mortgage_eligible: input.mortgage_eligible, ownership: ownership, pref: input.pref, building: input.building, cost: input.cost, override_reason: 'OVR_OTHER', override_note: 'x' }));
        eq(tag + ' 선택 ' + m, rr.warnings.indexOf('SELECTED_METHOD_NOT_ALLOWED') >= 0, allowed.indexOf(m) < 0);
      });
    }); }); }); }); }); });
  }
  ALLN.forEach(function (id) { ok('고지 분기 도달 ' + id, cov.N[id] === 1); });
  ALLG.forEach(function (id) { ok('유의사항 분기 도달 ' + id, cov.G[id] === 1); });
  ['A_RECON_CONFLICT', 'TRUST_ONLY_RECON', 'MORTGAGE_ONLY_RENT', 'PREF_CONFLICT_RENT_RECON', 'OWNERSHIP_MISSING', 'COST_RELIEF_SUNSET'].forEach(function (w) { ok('경고 도달 ' + w, cov.W[w] === 1); });
  ['R1', 'R2', 'R3', 'R5', 'R6', 'R7', 'R9', 'R10', 'R11', 'R12', 'R13'].forEach(function (id) {
    // R1~R6은 등급 판정이라 위 전수에서는 선호 경로 없이도 나오지만, R7·R11~R13은 B·C 두 방식 경로에서만 나온다.
    ok('사유 도달 ' + id, cov.R[id] === 1);
  });
  ['TRUST_REQUIRED', 'TRUST_ONLY', 'MORTGAGE_ONLY', 'TRUST_RECOMMENDED', 'MORTGAGE_RECOMMENDED', 'MORTGAGE_SELECTABLE'].forEach(function (id) { ok('결과 도달 ' + id, cov.REC[id] === 1); });
  console.log('고지 전수 ' + n + '건');
});

/* ---------- 결정성·순수성 ---------- */
section('결정성', function () {
  var x = mk(8, { pref: { own: 'IMPORTANT', rent: 'DEPOSIT', recon: 'PLANNED' } });
  var before = JSON.stringify(x);
  var a = ev(x), b = ev(x);
  eq('같은 입력 같은 결과', a, b);
  eq('입력을 바꾸지 않음', JSON.stringify(x), before);
  a.disclosures.push('ZZ'); a.input_snapshot.q1 = 'N';
  eq('결과 수정이 입력에 영향 없음', JSON.stringify(x), before);
  eq('결과 수정이 다음 결과에 영향 없음', ev(x).disclosures.indexOf('ZZ'), -1);
  ok('설정 객체 노출', E.COL15_CFG.ruleVersion === '1.5' && E.COL15_CFG.reconAgedYears === 30 && E.COL15_CFG.tax.reliefEnd === '2027-12-31');
});
section('정적 검사', function () {
  ok('현재 시각 미사용', !/new Date\(\s*\)/.test(SRC) && !/Date\.now\s*\(/.test(SRC) && !/performance\.now/.test(SRC));
  ok('DOM·저장소·네트워크 미사용', !/\b(document|window|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|navigator|alert|console)\b/.test(SRC));
  ok('import/export 미사용', !/^\s*(import|export)\b/m.test(SRC) && !/require\s*\(/.test(SRC));
  ok('기존 colEval과 이름 충돌 없음', !/function\s+colEval\s*\(/.test(SRC));
  ok('고지 문구를 담지 않음(3단계로 분리)', SRC.indexOf('이 내용을 설명받았습니다') < 0);
});

console.log('조합 ' + combos + ' 통과 ' + pass + ' 실패 ' + fail);
process.exitCode = fail ? 1 : 0;
