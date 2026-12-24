/* js/collateral-v15.js — 담보제공방식 추천 판정 엔진 (요건정의서 v1.5, 처리계획 1단계)
 * - 순수 함수. DOM·전역 상태·저장소·네트워크·현재 시각을 쓰지 않는다. 기준일은 input.as_of로만 받는다.
 * - 입력 오류(400)는 예외 대신 {status:'ERROR', code:400, errors:[...]} 로 반환한다.
 * - 고지(N)·상담원 유의사항(G)은 ID 목록만 반환한다. 문구는 3단계(js/collateral-text.js)에서 만든다.
 * - 4단계에서 화면을 바꾸기 전까지 기존 js/collateral.js(colEval)와 함께 둔다. 이름이 겹치지 않는다(col15·COL15 접두).
 * - 고객 입력값을 저장·전송하지 않는다. 결과의 input_snapshot은 호출한 쪽 메모리에만 있다.
 */
var COL15_CFG = {
  ruleVersion: '1.5',
  tax: { rateNum: 2, rateDen: 1000, reliefPct: 50, reliefEnd: '2027-12-31', eduPct: 20, floorUnit: 10 },
  costBands: { lowMax: 500000, midMax: 1000000 },
  reconAgedYears: 30,
  display: {
    TRUST_REQUIRED: '신탁방식으로만 가입 (사망 후 상속처리 곤란)',
    TRUST_ONLY: '신탁방식만 가능 (저당권 이용 불가 조건)',
    MORTGAGE_ONLY: '저당권방식만 가능 (신탁 이용 불가 주택)',
    TRUST_RECOMMENDED: '신탁 권장 / 저당권 선택 가능 (B등급: 저당권 선택 시 고지확인서)',
    MORTGAGE_RECOMMENDED: '저당권 권장 / 신탁 선택 가능',
    MORTGAGE_SELECTABLE: '신탁 우선 안내 / 저당권 선택 가능 (고지확인서 필수)',
    MANUAL_REVIEW: '두 방식 모두 이용 불가 — 수기 심사',
    NEED_INPUT: '입력 필요: ',
    PROVISIONAL_PREFIX: '잠정 — 서류 확인 후 재판정 / '
  }
};

function col15Blank(v) { return v === undefined || v === null || v === ''; }
function col15In(v, list) { return list.indexOf(v) >= 0; }
function col15IntDiv(a, b) { return (a - (a % b)) / b; }
function col15Floor(n, unit) { return n - (n % unit); }

function col15ParseDate(s) {
  if (typeof s !== 'string') return null;
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3];
  var dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y: y, m: mo, d: d, s: s };
}
function col15YearsBetween(from, to) {
  var n = to.y - from.y;
  if (to.m < from.m || (to.m === from.m && to.d < from.d)) n--;
  return n;
}
function col15ClassRank(c) { return c === '낮음' ? 1 : c === '보통' ? 2 : c === '높음' ? 3 : 0; }
function col15CostClass(total) {
  var b = COL15_CFG.costBands;
  return total <= b.lowMax ? '낮음' : total <= b.midMax ? '보통' : '높음';
}

/* 5.3 비용: 정수 연산(부동소수점 오차 방지). 기준일이 감면 종료일 이전(포함)이면 감면 적용. */
function colCost15(amount, asOf) {
  var t = COL15_CFG.tax;
  function calc(pct) {
    var reg = col15Floor(col15IntDiv(amount * t.rateNum * (100 - pct), t.rateDen * 100), t.floorUnit);
    var edu = col15Floor(col15IntDiv(reg * t.eduPct, 100), t.floorUnit);
    return { registration_tax: reg, education_tax: edu, total: reg + edu };
  }
  var relief = asOf <= t.reliefEnd;
  var c = calc(relief ? t.reliefPct : 0);
  return {
    registration_tax: c.registration_tax, education_tax: c.education_tax, total: c.total,
    relief_applied: relief, relief_end: t.reliefEnd, total_without_relief: calc(0).total,
    cost_class: col15CostClass(c.total)
  };
}

function col15Err(errs) {
  return { status: 'ERROR', code: 400, errors: errs, rule_version: COL15_CFG.ruleVersion };
}

function colEvalV15(input) {
  var CFG = COL15_CFG, errs = [];
  function bad(f, m) { errs.push({ field: f, message: m }); }
  if (!input || typeof input !== 'object') return col15Err([{ field: 'input', message: '입력 객체가 필요합니다' }]);
  var i = input;

  /* ---- 입력 검증 (400) ---- */
  var asOf = col15ParseDate(i.as_of);
  if (!asOf) bad('as_of', '기준일(YYYY-MM-DD)이 필요합니다');
  var YNU = ['Y', 'N', 'UNKNOWN'], YN = ['Y', 'N'];
  var q = {};
  ['q1', 'q2', 'q3', 'q4', 'q5'].forEach(function (k) {
    q[k] = col15Blank(i[k]) ? null : i[k];
    if (q[k] !== null && !col15In(q[k], YNU)) bad(k, '허용되지 않은 값입니다');
  });
  var trustOk = col15Blank(i.trust_eligible) ? 'Y' : i.trust_eligible;
  var mortOk = col15Blank(i.mortgage_eligible) ? 'Y' : i.mortgage_eligible;
  if (!col15In(trustOk, YN)) bad('trust_eligible', '허용되지 않은 값입니다');
  if (!col15In(mortOk, YN)) bad('mortgage_eligible', '허용되지 않은 값입니다');
  var ownership = col15Blank(i.ownership) ? null : i.ownership;
  if (ownership !== null && !col15In(ownership, ['SOLE', 'JOINT', 'OTHER'])) bad('ownership', '허용되지 않은 값입니다');
  var pref = i.pref || {};
  var pOwn = col15Blank(pref.own) ? null : pref.own;
  var pRent = col15Blank(pref.rent) ? null : pref.rent;
  var pRecon = col15Blank(pref.recon) ? null : pref.recon;
  if (pOwn !== null && !col15In(pOwn, ['IMPORTANT', 'NOT_IMPORTANT'])) bad('pref.own', '허용되지 않은 값입니다');
  if (pRent !== null && !col15In(pRent, ['DEPOSIT', 'MONTHLY', 'NONE'])) bad('pref.rent', '허용되지 않은 값입니다');
  if (pRecon !== null && !col15In(pRecon, ['PLANNED', 'AGED', 'LOW'])) bad('pref.recon', '허용되지 않은 값입니다');
  var apprRaw = (i.building && !col15Blank(i.building.approval_date)) ? i.building.approval_date : null;
  var appr = null;
  if (apprRaw !== null) {
    appr = col15ParseDate(apprRaw);
    if (!appr) bad('building.approval_date', '사용승인일(YYYY-MM-DD)이 올바르지 않습니다');
    else if (asOf && appr.s > asOf.s) bad('building.approval_date', '사용승인일이 기준일보다 늦습니다');
  }
  var selected = col15Blank(i.selected_method) ? null : i.selected_method;
  if (selected !== null && !col15In(selected, ['저당권', '신탁'])) bad('selected_method', '허용되지 않은 값입니다');
  var ovrReason = col15Blank(i.override_reason) ? null : i.override_reason;
  if (ovrReason !== null && !col15In(ovrReason, ['OVR_GENERATION', 'OVR_SPOUSE', 'OVR_BENEFICIARY', 'OVR_OTHER'])) bad('override_reason', '허용되지 않은 값입니다');
  var ovrNote = col15Blank(i.override_note) ? null : String(i.override_note);

  /* 비용 입력 검증 (5.3). 설정금액이 있으면 어느 경로에서든 계산·검증한다. */
  var c = i.cost || {};
  var CLS = ['낮음', '보통', '높음'];
  var cMode = col15Blank(c.input_mode) ? null : c.input_mode;
  var cAmt = col15Blank(c.collateral_amount) ? null : c.collateral_amount;
  var cSelf = col15Blank(c.self_class) ? null : c.self_class;
  var cAdj = col15Blank(c.adjusted_class) ? null : c.adjusted_class;
  var cReason = col15Blank(c.adjust_reason) ? null : c.adjust_reason;
  if (cMode !== null && !col15In(cMode, ['AMOUNT', 'SELF'])) bad('cost.input_mode', '허용되지 않은 값입니다');
  if (cAmt !== null && !(typeof cAmt === 'number' && isFinite(cAmt) && cAmt > 0 && Math.floor(cAmt) === cAmt && cAmt <= 1e13)) bad('cost.collateral_amount', '설정금액은 0보다 큰 정수(원)여야 합니다');
  if (cSelf !== null && !col15In(cSelf, CLS)) bad('cost.self_class', '허용되지 않은 값입니다');
  if (cAdj !== null && !col15In(cAdj, CLS)) bad('cost.adjusted_class', '허용되지 않은 값입니다');
  if (cReason !== null && cReason !== 'ADJ_COST_BURDEN') bad('cost.adjust_reason', '허용되지 않은 값입니다');
  if (cMode === null) cMode = (cAmt !== null) ? 'AMOUNT' : (cSelf !== null ? 'SELF' : null);
  var baseCls = null, costDetail = null, costTotal = null, finalCls = null, adjReason = null, costAdjusted = false;
  if (!errs.length) {
    if (cMode === 'AMOUNT' && cAmt !== null) {
      costDetail = colCost15(cAmt, asOf.s);
      costTotal = costDetail.total; baseCls = costDetail.cost_class;
    } else if (cMode === 'SELF' && cSelf !== null) {
      baseCls = cSelf;
    }
    if (cAdj !== null) {
      if (cMode === 'SELF') bad('cost.adjusted_class', '자기평가(SELF)에서는 조정할 수 없습니다');
      else if (baseCls !== null) {
        if (col15ClassRank(cAdj) < col15ClassRank(baseCls)) bad('cost.adjusted_class', '비용 분류는 하향 조정할 수 없습니다');
        else if (cAdj !== baseCls && cReason === null) bad('cost.adjust_reason', '조정 사유(ADJ_COST_BURDEN)가 필요합니다');
      }
    }
  }
  if (errs.length) return col15Err(errs);
  finalCls = baseCls;
  if (baseCls !== null && cAdj !== null && cAdj !== baseCls) { finalCls = cAdj; adjReason = cReason; costAdjusted = true; }

  /* ---- 결과 뼈대 ---- */
  var warnings = [];
  function warn(w) { if (warnings.indexOf(w) < 0) warnings.push(w); }
  var res = {
    status: 'OK', missing: [], case_id: null, grade: null, recommendation: null, basis: null,
    display_guide: null, allowed_methods: [],
    recon: null, recon_source: null, recon_years: null,
    cost_input_mode: null, cost_amount: null, cost_base_class: null, cost_class: null, cost_adjust_reason: null, cost_detail: null,
    reason_codes: [], disclosures: [], counselor_notes: [],
    confirmation_required_for: [], confirmation_form: null, confirmation_required: null,
    selected_method: selected, override: null,
    provisional: false, warnings: warnings,
    rule_version: CFG.ruleVersion, timestamp: (typeof i.timestamp === 'string') ? i.timestamp : null,
    input_snapshot: JSON.parse(JSON.stringify(i))
  };
  function guide(key, extra) {
    var g = (CFG.display[key] || '') + (extra || '');
    return res.provisional ? CFG.display.PROVISIONAL_PREFIX + g : g;
  }
  function needInput(list) {
    res.status = 'NEED_INPUT'; res.missing = list; res.recommendation = null;
    res.display_guide = guide('NEED_INPUT', list.join(', '));
    return res;
  }

  /* ---- 0. 검증 ---- */
  if (q.q1 !== 'Y' && q.q1 !== 'N') return needInput(['q1']);
  var act = {};
  act.q3 = (q.q1 === 'Y');
  act.q4 = (q.q1 === 'Y' && q.q2 === 'Y' && q.q3 === 'Y');
  act.q5 = (q.q2 === 'Y' || (q.q1 === 'Y' && q.q3 === 'Y'));
  var missing = [];
  if (q.q2 === null) missing.push('q2');
  ['q3', 'q4', 'q5'].forEach(function (k) {
    if (act[k] && q[k] === null) missing.push(k);
    if (!act[k] && q[k] !== null) { warn('INACTIVE_INPUT_IGNORED'); q[k] = null; }
  });
  if (missing.length) return needInput(missing);

  /* ---- 1. UNKNOWN 보수 매핑 ---- */
  var e2 = q.q2 === 'UNKNOWN' ? 'N' : q.q2;
  var e3 = act.q3 ? (q.q3 === 'UNKNOWN' ? 'N' : q.q3) : null;
  var e4 = act.q4 ? (q.q4 === 'UNKNOWN' ? 'Y' : q.q4) : null;
  var e5 = act.q5 ? (q.q5 === 'UNKNOWN' ? 'Y' : q.q5) : null;
  res.provisional = (q.q2 === 'UNKNOWN') || (act.q3 && q.q3 === 'UNKNOWN') || (act.q4 && q.q4 === 'UNKNOWN') || (act.q5 && q.q5 === 'UNKNOWN');
  if (res.provisional) warn('PROVISIONAL_UNKNOWN');

  /* ---- 2. 위험 등급 + 케이스 ---- */
  var grade = 'C', reasons = [];
  if (e2 === 'N') { grade = 'A'; reasons.push('R1'); }
  if (q.q1 === 'Y' && e3 === 'N') { grade = 'A'; reasons.push('R2'); }
  if (act.q5 && e5 === 'Y') { grade = 'A'; reasons.push('R3'); }
  if (grade !== 'A' && act.q4 && e4 === 'Y') { grade = 'B'; reasons.push('R5'); }
  if (grade === 'C') reasons.push('R6');
  var caseId;
  if (q.q1 === 'N') caseId = (e2 === 'N') ? 1 : (e5 === 'Y' ? 2 : 3);
  else if (e2 === 'N' && e3 === 'N') caseId = 4;
  else if (e2 === 'Y' && e3 === 'N') caseId = 5;
  else if (e2 === 'N' && e3 === 'Y') caseId = 6;
  else caseId = (e5 === 'Y') ? 7 : ((act.q4 && e4 === 'Y') ? 8 : 9);
  res.grade = grade; res.case_id = caseId; res.reason_codes = reasons;

  if (trustOk === 'N' && mortOk === 'N') {
    res.status = 'MANUAL_REVIEW'; res.display_guide = guide('MANUAL_REVIEW');
    return res;
  }

  /* ---- 3. 선호 판정값 ---- */
  if (q.q1 === 'Y') {
    if (ownership === null) warn('OWNERSHIP_MISSING');
  }
  if (ownership === 'OTHER') warn('OWNERSHIP_OUT_OF_SCOPE');
  var recon = null, reconSrc = null, reconYears = null;
  if (appr) reconYears = col15YearsBetween(appr, asOf);
  if (pRecon === 'PLANNED') { recon = 'PLANNED'; reconSrc = 'COUNSELOR'; }
  else if (appr) {
    recon = reconYears >= CFG.reconAgedYears ? 'AGED' : 'LOW';
    reconSrc = 'AUTO';
    if (pRecon === 'LOW' && recon === 'AGED') warn('RECON_AUTO_UPGRADED');
  } else {
    warn('RECON_AUTO_UNAVAILABLE');
    if (pRecon !== null) { recon = pRecon; reconSrc = 'COUNSELOR'; }
  }
  if (recon === null) return needInput(['pref.recon']);
  res.recon = recon; res.recon_source = reconSrc; res.recon_years = reconYears;
  var dT = (pRent === 'DEPOSIT'), dM = (recon === 'PLANNED'), conflict = dT && dM;

  /* 비용(5.3): 산출했으면 결과에 싣는다. 경로에 따라 판정에는 안 쓸 수 있다. */
  if (cMode !== null && baseCls !== null) {
    res.cost_input_mode = cMode; res.cost_amount = costTotal; res.cost_base_class = baseCls;
    res.cost_class = finalCls; res.cost_adjust_reason = adjReason; res.cost_detail = costDetail;
    if (costDetail) warn('COST_RELIEF_SUNSET');
    if (costAdjusted) warn('COST_ADJUSTED');
  }

  /* ---- 4~7. 방식 결정 ---- */
  var rec, basis, allowed, dir;
  if (mortOk === 'N') {
    rec = 'TRUST_ONLY'; basis = 'ELIGIBILITY'; allowed = ['신탁']; reasons.push('R9');
  } else if (trustOk === 'N') {
    rec = 'MORTGAGE_ONLY'; basis = 'ELIGIBILITY'; allowed = ['저당권']; reasons.push('R9');
  } else if (grade === 'A') {
    rec = 'TRUST_REQUIRED'; basis = 'GRADE'; allowed = ['신탁'];
  } else {
    var miss6 = [];
    if (pOwn === null) miss6.push('pref.own');
    if (pRent === null) miss6.push('pref.rent');
    if (finalCls === null) miss6.push('cost');
    if (miss6.length) return needInput(miss6);
    if (dT !== dM) { dir = dT ? '신탁' : '저당권'; basis = 'DECISIVE'; reasons.push(dT ? 'R12' : 'R11'); }
    else if (pOwn === 'IMPORTANT') { dir = '저당권'; basis = 'OWN'; reasons.push('R13'); }
    else {
      basis = 'COST'; reasons.push('R7');
      if (grade === 'B') dir = (finalCls === '낮음') ? '저당권' : '신탁';
      else dir = (finalCls === '높음') ? '신탁' : '저당권';
    }
    if (conflict) warn('PREF_CONFLICT_RENT_RECON');
    if (grade === 'B') rec = (dir === '저당권') ? 'MORTGAGE_SELECTABLE' : 'TRUST_RECOMMENDED';
    else rec = (dir === '저당권') ? 'MORTGAGE_RECOMMENDED' : 'TRUST_RECOMMENDED';
    allowed = ['저당권', '신탁'];
  }
  var hasT = allowed.indexOf('신탁') >= 0, hasM = allowed.indexOf('저당권') >= 0;
  if (hasT) reasons.push('R10');
  res.recommendation = rec; res.basis = basis; res.allowed_methods = allowed; res.reason_codes = reasons;
  res.display_guide = guide(rec);

  /* ---- 8. 고지·상담원 유의사항 (7.1) ---- */
  var N = [];
  if (grade === 'A' && hasT) N.push('N1');
  else if (grade === 'A' && !hasT) N.push('N1-S');
  else if (grade === 'B' && hasM) N.push('N2');
  else if (grade === 'C' && hasM) N.push(q.q1 === 'Y' ? 'N3' : 'N3-B');
  if (hasT) { N.push('N4'); N.push('N9'); }
  if (hasM) N.push('N6');
  if (recon === 'PLANNED' || recon === 'AGED') {
    if (hasT) N.push(recon === 'PLANNED' ? 'N7-a' : 'N7-b');
    if (hasM) N.push('N7-c');
  }
  if (pRent === 'DEPOSIT') { if (hasT) N.push('N8-a'); if (hasM) N.push('N8-b'); }
  else if (pRent === 'MONTHLY') N.push('N8-c');
  N.push('N5');
  res.disclosures = N;

  /* 경고 (9.3) */
  if (grade === 'A' && recon === 'PLANNED' && hasT && !hasM) warn('A_RECON_CONFLICT');
  if (rec === 'TRUST_ONLY' && recon === 'PLANNED') warn('TRUST_ONLY_RECON');
  if (rec === 'MORTGAGE_ONLY' && dT) warn('MORTGAGE_ONLY_RENT');
  var G = [];
  if (q.q1 === 'Y' && (ownership === 'SOLE' || ownership === null)) G.push('G1');
  if (q.q1 === 'Y' && hasM) G.push('G2');
  if (warnings.indexOf('A_RECON_CONFLICT') >= 0) G.push('G3');
  if (warnings.indexOf('PREF_CONFLICT_RENT_RECON') >= 0) G.push('G4');
  if (warnings.indexOf('TRUST_ONLY_RECON') >= 0) G.push('G5');
  if (warnings.indexOf('MORTGAGE_ONLY_RENT') >= 0) G.push('G6');
  if (q.q1 === 'Y' && ownership === 'JOINT') G.push('G7');
  res.counselor_notes = G;

  /* ---- 확인서 (8.3) ---- */
  if (grade === 'A' && rec === 'MORTGAGE_ONLY') { res.confirmation_required_for = ['저당권']; res.confirmation_form = 'N1-S'; }
  else if (grade === 'B' && hasM) { res.confirmation_required_for = ['저당권']; res.confirmation_form = 'N2'; }

  /* ---- 고객 선택·전환 (8절) ---- */
  var recMethod = (rec === 'TRUST_REQUIRED' || rec === 'TRUST_ONLY' || rec === 'TRUST_RECOMMENDED') ? '신탁'
    : (rec === 'MORTGAGE_ONLY' || rec === 'MORTGAGE_RECOMMENDED') ? '저당권' : null;
  if (grade === 'A' && ovrReason === 'OVR_GENERATION' && !hasM) warn('A_GENERATION_BLOCKED');
  if (selected !== null) {
    res.confirmation_required = res.confirmation_required_for.indexOf(selected) >= 0;
    if (allowed.indexOf(selected) < 0) warn('SELECTED_METHOD_NOT_ALLOWED');
    else if (recMethod !== null && selected !== recMethod) {
      var m8 = [];
      if (ovrReason === null) m8.push('override_reason');
      else if (ovrReason === 'OVR_OTHER' && ovrNote === null) m8.push('override_note');
      if (m8.length) { res.status = 'NEED_INPUT'; res.missing = m8; res.display_guide = guide('NEED_INPUT', m8.join(', ')); }
      else res.override = { from: recMethod, to: selected, reason: ovrReason, note: ovrNote };
    }
  }
  return res;
}
