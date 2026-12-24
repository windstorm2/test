/* tests/collateral-v15-text.js — 고지·유의사항·확인서 문구 시험 (요건정의서 v1.5 7절·8.3·9.3, 처리계획 3단계)
 * 실행: node tests/collateral-v15-text.js   (실패가 있으면 종료코드 1)
 * 엔진(js/collateral-v15.js)과 문구(js/collateral-text.js)를 Function으로 함께 읽어 온다.
 * 분기 기대값은 요건 7.2의 {앞 / 뒤}·[조건] 표기를 시험에 따로 옮긴 것이다. 문구 전체의 원문 대조는 아니다
 * (요건정의서 원문은 저장소에 두지 않는다).
 */
var fs = require('fs'), path = require('path');
function read(f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); }
var ENG = read('collateral-v15.js'), TXT = read('collateral-text.js');
var M = new Function(ENG + '\n' + TXT + '\nreturn { ev: colEvalV15, render: colRender15, confirm: colConfirm15, fmt: col15Fmt,' +
  ' N: COL15_NOTICE, G: COL15_COUNSELOR, W: COL15_WARN, OVR: COL15_OVR, CF: COL15_CONFIRM, PLAN: COL15_CONFIRM_PLAN,' +
  ' PENDING: COL15_TEXT_PENDING, CTX: COL15_CTX_NAMES, VARS: COL15_VARS_NAMES };')();

var pass = 0, fail = 0, shown = {};
function ok(name, cond, extra) {
  if (cond) { pass++; return; }
  fail++;
  var key = name.split(' | ')[0];           // 전수에서 같은 실패는 3건까지만 출력
  shown[key] = (shown[key] || 0) + 1;
  if (shown[key] <= 3) console.log('FAIL', name, extra === undefined ? '' : extra);
}
function eq(name, a, b) { var x = JSON.stringify(a), y = JSON.stringify(b); ok(name, x === y, x + ' != ' + y); }
function section(id, fn) { try { fn(); } catch (e) { fail++; console.log('FAIL', id, 'exception', e && e.stack || e); } }

/* ---------- 입력 도우미 ---------- */
var FAM = {
  1: { q1: 'N', q2: 'N' }, 2: { q1: 'N', q2: 'Y', q5: 'Y' }, 3: { q1: 'N', q2: 'Y', q5: 'N' },
  4: { q1: 'Y', q2: 'N', q3: 'N' }, 5: { q1: 'Y', q2: 'Y', q3: 'N', q5: 'N' }, 6: { q1: 'Y', q2: 'N', q3: 'Y', q5: 'N' },
  7: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'N', q5: 'Y' }, 8: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'Y', q5: 'N' },
  9: { q1: 'Y', q2: 'Y', q3: 'Y', q4: 'N', q5: 'N' }
};
function mk(caseId, o) {
  o = o || {};
  var i = {}, k;
  for (k in FAM[caseId]) i[k] = FAM[caseId][k];
  i.trust_eligible = 'Y'; i.mortgage_eligible = 'Y'; i.ownership = 'SOLE';
  i.building = { approval_date: '2010-01-01' };
  i.pref = { own: 'NOT_IMPORTANT', rent: 'NONE', recon: null };
  i.cost = { input_mode: 'AMOUNT', collateral_amount: 360000000, self_class: null, adjusted_class: null, adjust_reason: null };
  i.as_of = '2026-12-23';
  for (k in o) {
    if (k === 'pref' || k === 'cost' || k === 'building') { for (var kk in o[k]) i[k][kk] = o[k][kk]; }
    else i[k] = o[k];
  }
  return i;
}
function run(caseId, o) { var r = M.ev(mk(caseId, o)); return { res: r, out: M.render(r) }; }
function textOf(x, id) {
  var hit = x.out.customer.filter(function (c) { return c.id === id; })[0];
  return hit ? hit.text : null;
}
function warnOf(x, code) {
  var hit = x.out.warnings.filter(function (c) { return c.code === code; })[0];
  return hit ? hit.text : null;
}
function inc(name, text, part) { ok(name, typeof text === 'string' && text.indexOf(part) >= 0, '없음: ' + part + ' ← ' + text); }
function exc(name, text, part) { ok(name, typeof text === 'string' && text.indexOf(part) < 0, '있음: ' + part + ' ← ' + text); }

/* 처리 뒤에 남으면 안 되는 것 */
var LEFTOVER = /[{}\[\]$\u0000]|\|\||\s\/\s|undefined|null|NaN/;
var SOURCE_NO = /[\u2460-\u2473]/;
/* 고객 문구에 나오면 안 되는 내부 표기 */
var INTERNAL = /요건|케이스|10\.\d|[NG][1-9](?![0-9])|R1[0-3]|확인 필요/;
function clean(name, s) {
  ok('치환 잔재 | ' + name, !LEFTOVER.test(s), s);
  ok('출처 번호 | ' + name, !SOURCE_NO.test(s), s);
  ok('앞뒤·겹친 공백 | ' + name, s === s.trim() && !/ {2}| [.,]/.test(s), JSON.stringify(s));
}

var ALLN = ['N1', 'N1-S', 'N2', 'N3', 'N3-B', 'N4', 'N5', 'N6', 'N7-a', 'N7-b', 'N7-c', 'N8-a', 'N8-b', 'N8-c', 'N9'];
var ALLG = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];

/* ---------- 1. 문구 목록 ---------- */
section('목록', function () {
  eq('고지 ID 목록', Object.keys(M.N).sort(), ALLN.slice().sort());
  eq('유의사항 ID 목록', Object.keys(M.G).sort(), ALLG.slice().sort());
  var codes = [], m, re = /warn\('([A-Z_]+)'\)/g;
  while ((m = re.exec(ENG))) if (codes.indexOf(m[1]) < 0) codes.push(m[1]);
  ok('엔진 경고 코드 추출', codes.length >= 14, codes.join(','));
  eq('경고 문구 = 엔진 경고 코드', Object.keys(M.W).sort(), codes.sort());
  ['OVR_GENERATION', 'OVR_SPOUSE', 'OVR_BENEFICIARY', 'OVR_OTHER', 'ADJ_COST_BURDEN'].forEach(function (c) { ok('전환·조정 사유 ' + c, !!M.OVR[c]); });
  eq('확인서 종류', Object.keys(M.CF).sort(), ['N1-S', 'N2']);
  Object.keys(M.CF).forEach(function (k) { ok('확인서 본문 ID ' + k, !!M.N[M.CF[k].noticeId]); });
});

/* ---------- 2. 서식 문법 ---------- */
section('서식', function () {
  var tpls = [];
  Object.keys(M.N).forEach(function (k) { tpls.push([k, M.N[k].title], [k, M.N[k].text]); });
  Object.keys(M.G).forEach(function (k) { tpls.push([k, M.G[k].title], [k, M.G[k].text]); });
  Object.keys(M.W).forEach(function (k) { tpls.push([k, M.W[k]]); });
  Object.keys(M.PLAN).forEach(function (k) { tpls.push([k, M.PLAN[k]]); });
  tpls.forEach(function (t) {
    var id = t[0], s = t[1], m;
    ok('출처 번호(원문 템플릿) ' + id, !SOURCE_NO.test(s), s);
    var re = /\[\[!?([A-Za-z0-9]+):/g;
    while ((m = re.exec(s))) ok('조건 이름 ' + id, M.CTX.indexOf(m[1]) >= 0, m[1]);
    var rv = /\{\$(\w+)\}/g;
    while ((m = rv.exec(s))) ok('값 이름 ' + id, M.VARS.indexOf(m[1]) >= 0, m[1]);
    eq('대괄호 짝 ' + id, s.split('[[').length, s.split(']]').length);
    eq('중괄호 짝 ' + id, s.split('{').length, s.split('}').length);
  });
});
section('col15Fmt', function () {
  var f = M.fmt;
  eq('q1=N은 앞', f('{가 / 나} 끝', { q1Y: false }), '가 끝');
  eq('q1=Y는 뒤', f('{가 / 나} 끝', { q1Y: true }), '나 끝');
  eq('조건 참', f('A [[hasT: B.]]', { hasT: true }), 'A B.');
  eq('조건 거짓', f('A [[hasT: B.]] C', { hasT: false }), 'A C');
  eq('부정 조건', f('[[!hasT: B]]', { hasT: false }), 'B');
  eq('그 외 문장', f('[[hasT: B || C]]', { hasT: false }), 'C');
  eq('값 치환', f('약 {$cost}원', {}, { cost: '1,000' }), '약 1,000원');
  ok('없는 값은 잔재로 남아 잡힘', LEFTOVER.test(f('{$cost}', {}, {})));
  eq('출처 번호 제거', f('끝[①③].', {}), '끝.');
});

/* ---------- 3. 분기별 문장 ---------- */
section('q1 앞/뒤', function () {
  var n = run(1), y = run(4);
  inc('N1 q1=N', textOf(n, 'N1'), '가입자가 사망한 뒤');
  exc('N1 q1=N 배우자 문장 없음', textOf(n, 'N1'), '배우자가');
  inc('N1 q1=Y', textOf(y, 'N1'), '부부가 모두 사망한 뒤');
  inc('N1 q1=Y 배우자 문장', textOf(y, 'N1'), '자녀 동의 없이 연금을 이어받습니다');
  inc('N4 q1=N', textOf(n, 'N4'), '가입자가 사망한 뒤');
  exc('N4 q1=N 사후수익자 없음', textOf(n, 'N4'), '사후수익자');
  exc('N4 q1=N 배우자 없음', textOf(n, 'N4'), '배우자');
  inc('N4 q1=N 변경 문장 맺음', textOf(n, 'N4'), '바꿀 수 있습니다. 귀속권리자가 모두 없으면');
  inc('N4 q1=Y 사후수익자', textOf(y, 'N4'), '사후수익자');
  inc('N4 q1=Y 배우자 변경 제한', textOf(y, 'N4'), '모두 사망하거나 포기한 경우에만');
  inc('N1-S q1=N', textOf(run(1, { trust_eligible: 'N' }), 'N1-S'), '가입자가 사망한 뒤');
  exc('N1-S q1=N 배우자 없음', textOf(run(1, { trust_eligible: 'N' }), 'N1-S'), '배우자');
  inc('N1-S q1=Y', textOf(run(4, { trust_eligible: 'N' }), 'N1-S'), '부부가 모두 사망한 뒤');
});
section('가족 사유', function () {
  var kin = '4촌 이내 친척', doc = '서류 발급과 송달';
  var t1 = textOf(run(1), 'N1'), t2 = textOf(run(2), 'N1'), t4 = textOf(run(4), 'N1');
  var both = textOf(run(5, { q5: 'Y' }), 'N1');
  inc('R1', t1, kin); exc('R1만', t1, doc);
  inc('R3', t2, doc); exc('R3만', t2, kin);
  inc('R1+R2', t4, kin); eq('R1·R2 문장은 한 번', t4.split(kin).length, 2);
  inc('R2+R3 친척', both, kin); inc('R2+R3 서류', both, doc);
});
section('공동소유·신탁 언급', function () {
  var joint = '배우자 지분에 같은 절차';
  [['N2', 8], ['N3', 9]].forEach(function (p) {
    var sole = textOf(run(p[1]), p[0]), jn = textOf(run(p[1], { ownership: 'JOINT' }), p[0]);
    var mo = textOf(run(p[1], { trust_eligible: 'N' }), p[0]);
    exc(p[0] + ' 단독', sole, joint); inc(p[0] + ' 공동', jn, joint);
    inc(p[0] + ' 신탁 허용', sole, '신탁방식은'); exc(p[0] + ' 저당권만', mo, '신탁방식');
  });
  exc('N1-S 단독', textOf(run(4, { trust_eligible: 'N' }), 'N1-S'), joint);
  inc('N1-S 공동', textOf(run(4, { trust_eligible: 'N', ownership: 'JOINT' }), 'N1-S'), joint);
  inc('N3-B 신탁 허용', textOf(run(3), 'N3-B'), '신탁방식은');
  exc('N3-B 저당권만', textOf(run(3, { trust_eligible: 'N' }), 'N3-B'), '신탁방식');
});
section('N6 비용', function () {
  var a = textOf(run(9), 'N6');
  inc('금액', a, '약 432,000원'); inc('감면 안내', a, '2027. 12. 31.까지'); inc('신탁 지원', a, '공사가 지원');
  var b = textOf(run(9, { as_of: '2028-01-01' }), 'N6');
  inc('감면 후 금액', b, '약 864,000원'); exc('감면 후 안내 없음', b, '50% 감면');
  var s = textOf(run(9, { cost: { input_mode: 'SELF', collateral_amount: null, self_class: '낮음' } }), 'N6');
  exc('자기평가: 금액 없음', s, '예상 금액'); exc('자기평가: 감면 문장 없음', s, '50% 감면');
  exc('저당권만: 신탁 언급 없음', textOf(run(9, { trust_eligible: 'N' }), 'N6'), '신탁');
});
section('N8-c·N9', function () {
  var m = { pref: { rent: 'MONTHLY' } };
  var both = textOf(run(9, m), 'N8-c');
  inc('N8-c 저당권', both, '임대 사실을 신고'); inc('N8-c 신탁', both, '관련 서류');
  var t = textOf(run(1, m), 'N8-c'); inc('N8-c 신탁만 서류', t, '관련 서류'); exc('N8-c 신탁만 저당권 없음', t, '저당권');
  var g = textOf(run(9, { trust_eligible: 'N', pref: { rent: 'MONTHLY' } }), 'N8-c');
  inc('N8-c 저당권만 신고', g, '임대 사실을 신고'); exc('N8-c 저당권만 신탁 없음', g, '신탁');
  inc('N9 A등급', textOf(run(1), 'N9'), '세대이음을 이용할 수 없습니다');
  exc('N9 C등급', textOf(run(9), 'N9'), '세대이음을 이용할 수 없습니다');
});
section('N7', function () {
  var x = run(9, { building: { approval_date: '1990-01-01' } });
  inc('N7-b 30년', textOf(x, 'N7-b'), '30년이 지나');
  inc('N7-b 제목', x.out.customer.filter(function (c) { return c.id === 'N7-b'; })[0].title, '30년');
});

/* ---------- 4. 경고·확인서 ---------- */
section('경고', function () {
  var none = run(9, { building: { approval_date: null } });
  eq('재건축 정보 없음은 입력 필요', [none.res.status, none.res.missing], ['NEED_INPUT', ['pref.recon']]);
  var w = warnOf(none, 'RECON_AUTO_UNAVAILABLE');
  exc('정보 없음: 판정했다고 하지 않음', w, '판정했습니다'); inc('정보 없음: 확인 안내', w, '건축물대장');
  var had = run(9, { building: { approval_date: null }, pref: { recon: 'LOW' } });
  inc('상담원 값 사용 안내', warnOf(had, 'RECON_AUTO_UNAVAILABLE'), '상담원 입력값으로 판정했습니다');
  inc('감면 중 경고', warnOf(run(9), 'COST_RELIEF_SUNSET'), '약 864,000원으로 늘어납니다');
  inc('감면 후 경고', warnOf(run(9, { as_of: '2028-01-01' }), 'COST_RELIEF_SUNSET'), '감면이 끝나');
});
section('확인서', function () {
  eq('필요 없으면 null', run(9).out.confirmation, null);
  var b = run(8), c = b.out.confirmation;
  eq('B 확인서', [c.form, c.required_for, c.required], ['N2', ['저당권'], null]);
  eq('본문 = N2 고지', c.text, textOf(b, 'N2'));
  var a = run(4, { trust_eligible: 'N' });
  eq('A 저당권만 확인서', [a.out.confirmation.form, a.out.confirmation.text === textOf(a, 'N1-S')], ['N1-S', true]);
  eq('G6 상황 한 줄', run(8, { trust_eligible: 'N', pref: { rent: 'DEPOSIT' } }).out.confirmation.plan_lines.length, 1);
  eq('G4 상황 한 줄', run(8, { pref: { rent: 'DEPOSIT', recon: 'PLANNED' } }).out.confirmation.plan_lines.length, 1);
  eq('계획 제약 없으면 0줄', c.plan_lines, []);
  /* D6 (나): 확인서가 없는 네 가지 경우에도 확인 줄이 나온다 */
  [['C 저당권만+보증금', run(9, { trust_eligible: 'N', pref: { rent: 'DEPOSIT' } })],
   ['C 상충', run(9, { pref: { rent: 'DEPOSIT', recon: 'PLANNED' } })],
   ['신탁만+재건축', run(8, { mortgage_eligible: 'N', pref: { recon: 'PLANNED' } })],
   ['A+재건축', run(1, { pref: { recon: 'PLANNED' } })]].forEach(function (p) {
    var f = p[1].out.confirmation;
    eq('계획 확인서 ' + p[0], f && [f.form, f.text, f.plan_lines.length], [null, '', 1]);
  });
  Object.keys(M.PLAN).forEach(function (k) {
    clean('확인서 줄 ' + k, M.fmt(M.PLAN[k], {}, {}));
    /* '이어받다'는 배우자·자녀 승계를 뜻한다. 재건축 때 연금이 유지되는 것은 '계속 받다' */
    exc('확인서 줄 승계 표현 ' + k, M.PLAN[k], '연금을 이어받');
  });
});
section('오류·순수성', function () {
  var e = M.ev({ q1: 'N' });
  eq('오류 결과는 빈 문구', [M.render(e).customer, M.render(e).counselor, M.render(e).warnings, M.render(e).confirmation], [[], [], [], null]);
  eq('결과 없음', M.render(null).status, null);
  var r = M.ev(mk(8)), before = JSON.stringify(r);
  var a = M.render(r), b = M.render(r);
  eq('같은 결과 같은 문구', a, b); eq('결과를 바꾸지 않음', JSON.stringify(r), before);
  ok('확인 전 문구 표시', a.pending.indexOf('N4') >= 0 && a.pending.indexOf('N6') >= 0 && a.pending.indexOf('N9') >= 0, JSON.stringify(a.pending));
  ok('DOM·저장소·네트워크·현재 시각 미사용', !/\b(document|window|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|navigator|alert|console)\b/.test(TXT) && !/new Date\(\s*\)|Date\.now\s*\(/.test(TXT));
  ok('import/export 미사용', !/^\s*(import|export)\b/m.test(TXT) && !/require\s*\(/.test(TXT));
});

/* ---------- 5. 전수: 엔진이 돌려주는 모든 ID에 문구가 있고 잔재가 없는지 ---------- */
section('전수', function () {
  var n = 0, seen = {};
  var INST = [{}, { mortgage_eligible: 'N' }, { trust_eligible: 'N' }, { trust_eligible: 'N', mortgage_eligible: 'N' }];
  var COSTS = [{ collateral_amount: 300000000 }, { collateral_amount: 1000000000 }, { input_mode: 'SELF', collateral_amount: null, self_class: '보통' }];
  var BUILD = [['2010-01-01', null], ['1990-01-01', 'LOW'], ['2010-01-01', 'PLANNED'], [null, 'AGED'], [null, null]];
  Object.keys(FAM).forEach(function (c) { INST.forEach(function (inst) { ['NONE', 'MONTHLY', 'DEPOSIT'].forEach(function (rent) { BUILD.forEach(function (bd) {
    ['SOLE', 'JOINT', 'OTHER', null].forEach(function (own) { COSTS.forEach(function (cost) { ['2026-12-23', '2028-01-01'].forEach(function (asOf) {
      var o = { ownership: own, pref: { rent: rent, recon: bd[1] }, building: { approval_date: bd[0] }, cost: cost, as_of: asOf };
      for (var k in inst) o[k] = inst[k];
      var x = run(c, o), r = x.res, out = x.out, tag = [c, JSON.stringify(inst), rent, bd.join(','), own, asOf].join('/');
      n++;
      eq('고지 순서 | ' + tag, out.customer.map(function (i) { return i.id; }), r.disclosures);
      eq('유의사항 순서 | ' + tag, out.counselor.map(function (i) { return i.id; }), r.counselor_notes);
      eq('경고 순서 | ' + tag, out.warnings.map(function (i) { return i.code; }), r.warnings);
      out.customer.concat(out.counselor).forEach(function (i) {
        seen[i.id] = 1;
        ok('문구 있음 | ' + i.id, !i.missing && !!i.title && !!i.text, tag);
        clean(i.id + ' ' + tag, i.title + ''); clean(i.id + ' ' + tag, i.text + '');
      });
      out.customer.forEach(function (i) { ok('고객 문구에 내부 표기 | ' + i.id, !INTERNAL.test(i.title + ' ' + i.text), i.text); });
      out.warnings.forEach(function (w) { seen[w.code] = 1; ok('경고 문구 있음 | ' + w.code, !w.missing && !!w.text, tag); clean(w.code + ' ' + tag, w.text + ''); });
      if (r.confirmation_form) {
        var cf = out.confirmation;
        ok('확인서 있음 | ' + tag, !!cf && !cf.missing && !!cf.title && !!cf.text, JSON.stringify(cf));
        if (cf) { clean('확인서 ' + tag, cf.title); clean('확인서 ' + tag, cf.text); cf.plan_lines.forEach(function (l) { clean('확인서 줄 ' + tag, l); }); }
      } else {
        var lines = r.warnings.filter(function (w) { return !!M.PLAN[w]; }).length;
        eq('계획 확인 | ' + tag, out.confirmation ? [out.confirmation.form, out.confirmation.plan_lines.length] : null, lines && r.recommendation ? [null, lines] : null);
      }
    }); }); }); }); }); });
  });
  ALLN.concat(ALLG).forEach(function (id) { ok('전수에서 도달 ' + id, seen[id] === 1); });
  console.log('전수 ' + n + '건');
});

console.log('통과 ' + pass + ' 실패 ' + fail);
process.exitCode = fail ? 1 : 0;
