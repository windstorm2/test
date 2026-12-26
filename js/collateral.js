/*
 * js/collateral.js : Step 5 담보제공방식 추천 화면 (요건정의서 v1.5)
 *
 * 판정은 js/collateral-v15.js(colEvalV15), 문구는 js/collateral-text.js(colRender15)가 맡고
 * 이 파일은 화면 값을 읽어 넘기고, 결과를 보여 주고, 고객 선택을 신청서(collateral_type)에 반영한다.
 *
 * colInit()     화면 준비 (js/main.js 끝에서 호출)
 * colRefresh()  값을 다시 읽어 판정 (updateDocList 첫머리에서 호출)
 *
 * collateral_type에는 아래를 모두 만족할 때만 값을 넣는다: 허용된 방식, 잠정 아님,
 * 필요한 전환 사유·확인 체크 완료. 신청서의 목록에서 직접 골라도 같은 검사를 거친다.
 * 고객 입력값은 저장·전송하지 않는다. 기록은 인쇄로 남긴다.
 */

var COL_METHOD = { '근저당권': '저당권', '신탁(포괄)': '신탁', '신탁(개별)': '신탁' };
var COL_PICK_NAME = { '근저당권': '저당권방식', '신탁(포괄)': '신탁방식(포괄)', '신탁(개별)': '신탁방식(개별)' };
/* 고른 방식에서 다시 확인할 고지(요건 8.1) */
var COL_ONLY_M = ['N2', 'N3', 'N3-B', 'N1-S', 'N6', 'N7-c', 'N8-b'];
var COL_ONLY_T = ['N1', 'N4', 'N9', 'N7-a', 'N7-b', 'N8-a'];
var COL_OVR_DIR = {
  '저당권': ['OVR_GENERATION', 'OVR_OTHER'],               // 신탁 → 저당권
  '신탁': ['OVR_SPOUSE', 'OVR_BENEFICIARY', 'OVR_OTHER']   // 저당권 → 신탁
};
var COL_MISSING = {
  q1: '배우자', q2: '신청자 자녀', q3: '배우자 자녀', q4: '자녀구성', q5: '자녀연락',
  'pref.own': '명의 유지', 'pref.rent': '임대차', 'pref.recon': '재건축 진행 여부',
  cost: '설정비용(Step 4 산출 또는 고객 평가)', override_reason: '전환 사유', override_note: '전환 사유 직접 기재'
};
/* 재건축 가능성 자동 판단 — 규정이 아닌 이용자 기준(2026-12-26 사용자 지정).
 * 90세까지 산다고 보고, 사용승인 후 경과연수 + (90 − 연소자 나이)가 40년을 넘으면 '향후 가능성 높음'. */
var COL_RECON_RULE = { lifeAge: 90, overYears: 40 };
var COL_REASON = {
  R1: '신청인(가입자)에게 자녀가 없음', R2: '배우자에게 자녀가 없음', R3: '자녀 중 서류상 장애', R5: '한쪽에게만 있는 자녀',
  R6: '일반 가족 구성', R7: '설정비용 기준으로 방향 결정', R9: '한 방식만 이용 가능', R10: '신탁 가능(귀속권리자 안내)',
  R11: '재건축 진행예정 → 저당권 쪽', R12: '임대 중이거나 임대가능성 있음 → 신탁 쪽', R13: '명의 유지 중요 → 저당권 쪽'
};
var COL_GRADE = { A: 'A (사망 후 상속처리 곤란)', B: 'B (배우자 승계 위험)', C: 'C (일반)' };

function colEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
function colVal(id) { var e = $(id); return e ? String(e.value || '') : ''; }
function colShow(id, on) { var e = $(id); if (e) e.style.display = on ? '' : 'none'; }
function colHtml(id, h) { var e = $(id); if (e && e.innerHTML !== h) e.innerHTML = h; }

function colToday() {
  var d = new Date(), p = function(n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
/* 건축물대장 사용승인일(YYYYMMDD) → YYYY-MM-DD. 날짜가 아니거나 기준일보다 늦으면 '' */
function colApprovalDate(raw, asOf) {
  var m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(raw || '').trim());
  if (!m) return '';
  var iso = m[1] + '-' + m[2] + '-' + m[3];
  return (col15ParseDate(iso) && +m[1] > 1900 && iso <= asOf) ? iso : '';
}

/* 화면이 정하는 값(소유형태, 재건축 자동 선택)을 판정 전에 맞춘다. 배우자는 입력이 없으면 없음으로 본다(colEngineInput). */
function colSync() {
  // 소유형태는 신청서의 소유구분과 같은 값을 쓴다(단독·공동만 허용).
  var radio = document.querySelector('input[name="ownership"]:checked');
  $('col_owner').value = radio && radio.value === '공동' ? '공동' : '단독';

  // 주소나 호가 바뀌면 그 주택에 딸린 답을 지운다.
  var addr = S.addr ? String(S.addr.roadAddr || '') + '|' + String(S.addr.jibunAddr || '') : '';
  var ho = colVal('hoSel') !== '' ? colVal('dongSel') + '/' + colVal('hoSel') : '';
  var moved = (addr && S.col.addrKey && addr !== S.col.addrKey) || (ho && S.col.hoKey && ho !== S.col.hoKey);
  if (addr) { if (addr !== S.col.addrKey) S.col.hoKey = ''; S.col.addrKey = addr; }
  if (ho) S.col.hoKey = ho;
  if (moved) {
    ['col_recon', 'col_costSelf', 'col_costAdj'].forEach(function(id) { $(id).value = ''; });
    S.col.reconKey = '';
  }

  // 재건축: 사용승인일·연소자 나이를 새로 얻으면 '미진행' 두 값 중 하나를 자동 선택한다. '진행중'은 바꾸지 않고, 자동 선택 뒤 직접 바꾼 값은 유지한다.
  var asOf = colToday(), auto = colReconAuto(colApprNow(asOf), colInputs().age, asOf);
  var key = auto ? auto.appr + '|' + auto.age : '';
  if (auto && key !== S.col.reconKey && colVal('col_recon') !== 'PLANNED') $('col_recon').value = auto.value;
  S.col.reconKey = key;

  // 숨겨지는 비용 답은 남기지 않는다. 상향 조정은 설정금액이 바뀌면 다시 받는다.
  var amount = colSetAmount();
  if (amount) $('col_costSelf').value = '';
  if (amount !== S.col.amount) $('col_costAdj').value = '';
  S.col.amount = amount;
}
/* Step 2 건축물대장의 사용승인일(YYYY-MM-DD, 없으면 '') */
function colApprNow(asOf) {
  var raw = (typeof S === 'object' && ((S.det && S.det.useAprDay) || (S.bld && S.bld.useAprDay))) || '';
  return colApprovalDate(raw, asOf);
}
/* 재건축 자동 판단(COL_RECON_RULE). 사용승인일이나 나이가 없으면 null */
function colReconAuto(appr, age, asOf) {
  if (!appr || age == null) return null;
  var years = col15YearsBetween(col15ParseDate(appr), col15ParseDate(asOf));
  var at90 = years + Math.max(0, COL_RECON_RULE.lifeAge - age);
  return { appr: appr, age: age, years: years, at90: at90, value: at90 > COL_RECON_RULE.overYears ? 'AGED' : 'LOW' };
}
function colHasSpouseInfo() {
  return colVal('spouseBirth').replace(/\D/g, '').length > 0 || colVal('sp_name').trim().length > 0 || colVal('sp_ssn').replace(/\D/g, '').length > 0;
}

/* 연소자 만나이와 상승률. Step 4 그래프(chart.js)와 지급기간 선택(pension.js)이 쓴다. */
function colAgeOf(v) {
  var s = String(v || '').replace(/\D/g, '');
  if (s.length === 6) s = ymd6To8(s);
  if (s.length !== 8) return null;
  var y = +s.slice(0, 4), m = +s.slice(4, 6), d = +s.slice(6, 8), t = new Date();
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  var a = t.getFullYear() - y;
  if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--;
  return a >= 0 && a < 130 ? a : null;
}
function colInputs() {
  var a1 = colAgeOf(colVal('ownerBirth')), a2 = colAgeOf(colVal('spouseBirth'));
  return {
    age: a1 == null ? null : (colHasSpouseInfo() && a2 != null ? Math.min(a1, a2) : a1),
    growth: colVal('col_growth') === '' ? null : Number(colVal('col_growth'))
  };
}

/* 예상연금을 산출한 조건. 설정금액은 주택가격과 나이에 따라 달라지므로 셋 중 하나라도 바뀌면 다시 산출해야 한다. */
function colPensionKey() {
  return [colVal('ownerBirth').replace(/\D/g, ''), colVal('spouseBirth').replace(/\D/g, ''), Number(colVal('housePrc')) || 0].join('|');
}
function colSetAmount() {
  var pr = S.pensionRes;
  if (!pr || !pr.guarantee || S.pensionKey !== colPensionKey()) return 0;
  var n = Number(pr.guarantee.setAmount);
  return n > 0 && n % 1 === 0 ? n : 0;
}

/* 화면 값 → 판정 엔진 입력. 선택·전환 값은 넣지 않는다. */
function colEngineInput() {
  var asOf = colToday();
  var spouse = colHasSpouseInfo();   // 배우자 입력이 없으면 배우자 없음
  var q2 = colVal('col_q2');
  var q3 = spouse ? colVal('col_q3') : '';
  var q4 = (spouse && q2 === 'Y' && q3 === 'Y') ? colVal('col_q4') : '';
  var q5 = (q2 === 'Y' || (spouse && q3 === 'Y')) ? colVal('col_q5') : '';
  var ownership = spouse && colVal('col_owner') === '공동' ? 'JOINT' : 'SOLE';
  var lease = colVal('col_lease');   // NOW 현재 임대 중 / PLAN 임대가능성 있음 / NONE 없음

  var price = Number(colVal('housePrc')) || 0;
  var setAmount = colSetAmount();
  var cost;
  if (setAmount > 0) {
    var adj = colVal('col_costAdj');
    var base = colCost15(setAmount, asOf).cost_class;
    if (adj && col15ClassRank(adj) <= col15ClassRank(base)) adj = '';   // 상향만 허용
    cost = { input_mode: 'AMOUNT', collateral_amount: setAmount, self_class: null, adjusted_class: adj || null, adjust_reason: adj ? 'ADJ_COST_BURDEN' : null };
  } else {
    var self = colVal('col_costSelf');
    cost = { input_mode: self ? 'SELF' : null, collateral_amount: null, self_class: self || null, adjusted_class: null, adjust_reason: null };
  }

  var appr = colApprNow(asOf);
  return {
    q1: spouse ? 'Y' : 'N', q2: q2 || null, q3: q3 || null, q4: q4 || null, q5: q5 || null,
    trust_eligible: 'Y',   // 신탁 제한 주택·정비사업 전환 기한은 상담원이 따로 확인한다(화면 입력 없음)
    mortgage_eligible: lease === 'NOW' ? 'N' : 'Y',
    ownership: ownership,
    building: { approval_date: null },   // 재건축은 화면에서 정한다(col_recon·colReconAuto). 엔진의 30년 자동 판정은 쓰지 않는다.
    pref: { own: colVal('col_own') || null, rent: { NOW: 'DEPOSIT', PLAN: 'DEPOSIT', NONE: 'NONE' }[lease] || null, recon: colVal('col_recon') || null },
    cost: cost,
    as_of: asOf,
    _screen: { lease: lease, price: price, appr: appr, reconAuto: colReconAuto(appr, colInputs().age, asOf) }
  };
}

/* 재건축을 화면 기준으로 정하므로, 사용승인일이 있으면 엔진의 '사용승인일 없음' 경고를 빼고 경과연수를 붙인다. */
function colReconNote(res, sc) {
  if (!sc.reconAuto) return res;
  res.warnings = (res.warnings || []).filter(function(w) { return w !== 'RECON_AUTO_UNAVAILABLE'; });
  res.recon_years = sc.reconAuto.years;
  return res;
}

/* 선택 상태를 비운다(입력이 바뀌었을 때) */
function colClearPick() {
  S.col.pick = ''; S.col.method = '';
  colClearChecks();
}
function colClearChecks() {
  ['col_ovr', 'col_ovrNote'].forEach(function(id) { $(id).value = ''; });
  ['col_ckNotice', 'col_ckForm', 'col_ckPlan0', 'col_ckPlan1', 'col_ckPlan2', 'col_ckPlan3'].forEach(function(id) { $(id).checked = false; });
}

/* 판정 + 선택 상태. 화면은 건드리지 않고 view를 만든다. */
function colJudge(inp) {
  var sc = inp._screen, engineIn = {};
  Object.keys(inp).forEach(function(k) { if (k !== '_screen') engineIn[k] = inp[k]; });
  var method = COL_METHOD[S.col.pick] || null;
  if (method) {
    engineIn.selected_method = method;
    engineIn.override_reason = colVal('col_ovr') || null;
    engineIn.override_note = colVal('col_ovrNote').trim() || null;
  }
  var res = colReconNote(colEvalV15(engineIn), sc);
  // A등급의 세대이음 요청은 거절하고 기록한다(요건 6.3·8.2).
  if (res.grade === 'A' && $('col_genReq').checked) {
    engineIn.override_reason = 'OVR_GENERATION';
    res = colReconNote(colEvalV15(engineIn), sc);
  }
  var view = { inp: inp, res: res, out: colRender15(res), method: method, todo: [], allowed: [] };
  var decided = res.status !== 'ERROR' && !!res.recommendation;
  view.decided = decided;
  view.allowed = decided ? res.allowed_methods : [];
  return view;
}

/* 고른 방식을 신청서에 넣기 전에 남은 일 */
function colTodo(view) {
  var res = view.res, m = view.method, todo = [];
  if (res.provisional) todo.push('서류를 확인하고 "모름" 답을 바꿔 다시 판정하기(잠정 결과로는 약정하지 않습니다)');
  (res.missing || []).forEach(function(k) { todo.push(COL_MISSING[k] || k); });
  if (!$('col_ckNotice').checked) todo.push('선택한 방식의 고지를 다시 설명했는지 체크');
  var c = view.out.confirmation;
  if (c) {
    if (c.form && c.required_for.indexOf(m) >= 0 && !$('col_ckForm').checked) todo.push(c.title + ' 확인 체크');
    if (c.plan_lines.some(function(_, i) { return !$('col_ckPlan' + i).checked; })) todo.push('계획 제약 확인 체크');
  }
  return todo;
}

function colRefresh() {
  if (!S.col || !$('colResult')) return;
  try {
    var sel = $('collateral_type');
    var fromList = !!sel && sel.value !== S.col.written;   // 신청서의 목록에서 직접 고른 경우
    if (fromList) S.col.pick = sel.value;

    colSync();
    var inp = colEngineInput();
    var sig = JSON.stringify(inp);
    if (S.col.sig !== null && sig !== S.col.sig) {
      if (S.col.pick && !fromList) S.col.resetNote = true;
      var keepPick = fromList ? S.col.pick : '';
      if (!S.col.genClicked) $('col_genReq').checked = false;
      colClearPick();
      S.col.pick = keepPick;
      S.col.blockedNote = '';
    }
    S.col.sig = sig;
    S.col.genClicked = false;
    var method = COL_METHOD[S.col.pick] || '';
    if (method !== S.col.method) { colClearChecks(); S.col.method = method; }

    var view = colJudge(inp);
    var blocked = '';
    if (S.col.pick && view.allowed.indexOf(view.method) < 0) {
      blocked = view.decided
        ? COL_PICK_NAME[S.col.pick] + '은 이 결과에서 선택할 수 없어 신청서에 넣지 않았습니다.'
        : 'Step 5 판정이 끝나야 담보제공방식을 고를 수 있습니다.';
      colClearPick();
      view = colJudge(inp);
      S.col.blockedNote = blocked;
    } else if (S.col.pick) S.col.blockedNote = '';
    view.todo = S.col.pick ? colTodo(view) : [];
    var applied = S.col.pick && !view.todo.length ? S.col.pick : '';
    if (sel) sel.value = applied;
    S.col.written = applied;
    S.col.view = view; S.col.last = view.res;

    colDraw(view, S.col.blockedNote);   // 같은 값의 input·change가 이어져도 안내가 남는다
    if (fromList && blocked && typeof showToast === 'function') showToast(blocked);
    if (S.pensionRes && typeof updateGuarantee === 'function') updateGuarantee(S.pensionRes);
  } catch (e) {
    if (window.console) console.error('collateral', e);
    // 판정에 실패하면 이전 선택이 신청서에 남지 않게 한다.
    if ($('collateral_type')) $('collateral_type').value = '';
    S.col.written = '';
    colHtml('colResult', '<div class="banner warn">담보방식 판정 중 오류가 났습니다. 화면을 새로고침하고 다시 입력해 주세요.</div>');
  }
}

/* ---------- 그리기 ---------- */
function colList(items) { return '<ul>' + items.map(function(x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
function colNoticeHtml(n, pending) {
  return '<div class="col-note"><h5>' + colEsc(n.title) + (pending ? ' <span class="col-tag">원문 확인 전</span>' : '') + '</h5><p>' + colEsc(n.text) + '</p></div>';
}

function colResultHtml(view) {
  var res = view.res, out = view.out, h = [];
  if (res.status === 'ERROR') return '<div class="banner warn">입력값을 확인하세요: ' + colEsc(res.errors.map(function(e) { return e.message; }).join(', ')) + '</div>';
  if (res.status === 'MANUAL_REVIEW') return '<h3>' + colEsc(res.display_guide) + '</h3><div class="col-one">담보제공방식을 고를 수 없습니다. 심사 담당자에게 넘기세요.</div>';
  if (!res.recommendation) {
    var miss = res.missing.map(function(k) { return COL_MISSING[k] || k; }).join(', ');
    return '<div class="banner info">입력 필요: ' + colEsc(miss) + '</div>';
  }
  h.push('<h3>' + colEsc(res.provisional ? '잠정 — 서류 확인 후 재판정 / ' : '') + colEsc(COL15_CFG.display[res.recommendation]) + '</h3>');
  h.push('<div class="col-kv">');
  h.push('<div><b>위험 등급</b>' + COL_GRADE[res.grade] + (res.grade === 'A' ? ' <span class="col-tag">저당권 차단 근거 확인 전</span>' : '') + '</div>');
  h.push('<div><b>가족 케이스</b>' + res.case_id + '번</div>');
  h.push('<div><b>재건축</b>' + { PLANNED: '진행중', AGED: '미진행(향후 가능성 높음)', LOW: '미진행(향후 가능성 낮음)' }[res.recon] + (res.recon_years != null ? ' (사용승인 후 ' + res.recon_years + '년)' : '') + '</div>');
  h.push('</div>');
  h.push('<h4>판정 사유</h4>' + colList(res.reason_codes.map(function(c) { return colEsc(COL_REASON[c] || c); })));
  h.push('<h4>고객에게 알려야 할 내용</h4>');
  out.customer.forEach(function(n) { h.push(colNoticeHtml(n, out.pending.indexOf(n.id) >= 0)); });
  if (out.counselor.length || out.warnings.length) {
    h.push('<div class="col-staff"><h4>상담원 전용 (고객 고지 아님)</h4>');
    if (out.warnings.length) h.push(colList(out.warnings.map(function(w) { return colEsc(w.text); })));
    out.counselor.forEach(function(g) { h.push(colNoticeHtml(g, false)); });
    h.push('</div>');
  }
  if (res.allowed_methods.indexOf('신탁') >= 0) h.push(colGuideHtml(view.inp));
  return h.join('');
}

/* 귀속권리자 지정 안내 (신탁방식 설명서 20번) */
function colGuideHtml(inp) {
  var child = inp.q2 === 'Y';
  var g = inp.q2 === 'UNKNOWN' ? '신청인(위탁자)의 자녀 유무를 확인한 뒤 아래 표에서 지정 방법을 고르세요.'
    : child ? '신청인(위탁자)에게 자녀가 있으므로 자녀 전원을 포괄지정하거나, 자녀·자녀의 배우자·손자녀 가운데 1인 이상을 개별지정할 수 있습니다. 그 밖의 사람은 1인만 개별지정할 수 있습니다.'
    : '신청인(위탁자)에게 자녀가 없으므로 3촌 이내 혈족·2촌 이내 인척(배우자의 자녀 등) 가운데 1인 이상 또는 그 밖의 사람 1인을 개별지정하거나, 배우자의 자녀 전원·형제자매 전원·손자녀 전원 가운데 하나로 포괄지정할 수 있습니다.';
  if (inp.ownership === 'JOINT') g += ' 부부 공동소유는 위탁자가 두 분이므로 지정 방법을 공사 기준으로 확인하세요.';
  return '<h4>귀속권리자 지정 안내 (신탁방식)</h4><ul><li>' + g + '</li></ul>' +
    '<table class="col-table"><tr><th>지정방법</th><th>위탁자 자녀</th><th>지정 대상</th></tr>' +
    '<tr><td>개별지정</td><td>있음</td><td>① 위탁자의 자녀, 자녀의 배우자, 손자녀, 보증약정 이후 혼인한 배우자 가운데 1인 이상 / ② 그 밖의 사람 1인 (①·② 중 하나)</td></tr>' +
    '<tr><td>개별지정</td><td>없음</td><td>① 위탁자의 3촌 이내 혈족(손자녀, 형제, 조카 등), 2촌 이내 인척(배우자의 자녀 등), 보증약정 이후 혼인한 배우자 가운데 1인 이상 / ② 그 밖의 사람 1인 (①·② 중 하나)</td></tr>' +
    '<tr><td>포괄지정</td><td>있음</td><td>자녀 전원</td></tr>' +
    '<tr><td>포괄지정</td><td>없음</td><td>① 사후수익자(배우자)의 자녀 전원 ② 위탁자의 형제·자매 전원 ③ 위탁자의 손자녀 전원 가운데 하나. ②, ③은 귀속권리자가 되는 사람 중 1인 이상의 개인정보 제공 동의 필요</td></tr></table>';
}

/* 선택할 수 없는 방식의 이유 */
function colWhyBlocked(view) {
  var res = view.res, why = [];
  if (!view.decided || res.status === 'MANUAL_REVIEW') return '';
  if (view.allowed.indexOf('저당권') < 0) {
    why.push(view.inp.mortgage_eligible === 'N' ? '저당권방식 선택 불가: 현재 임대 중입니다(임대차가 있으면 저당권을 쓸 수 없습니다).'
      : '저당권방식 선택 불가: A등급(가족 구성)입니다. 세대이음도 이용할 수 없습니다.');
  }
  if (view.allowed.indexOf('신탁') < 0) why.push('신탁방식 선택 불가: 신탁을 이용할 수 없는 주택 또는 조건입니다.');
  return why.map(colEsc).join('<br>');
}

function colDraw(view, blocked) {
  var inp = view.inp, res = view.res, sc = inp._screen;
  // 질문 표시
  colShow('col_ownerWrap', inp.q1 === 'Y');
  colShow('col_q3Wrap', inp.q1 === 'Y');
  colShow('col_q4Wrap', inp.q1 === 'Y' && inp.q2 === 'Y' && inp.q3 === 'Y');
  colShow('col_q5Wrap', inp.q2 === 'Y' || (inp.q1 === 'Y' && inp.q3 === 'Y'));
  var ra = sc.reconAuto;
  colHtml('col_reconHint', ra
    ? colEsc('재건축 자동 판단(참고, 규정 아님): 사용승인 ' + ra.appr + ' · 경과 ' + ra.years + '년 + (90 − ' + ra.age + '세) = ' + ra.at90 + '년 → ' + (ra.value === 'AGED' ? '향후 가능성 높음' : '향후 가능성 낮음') + ' (40년 초과면 높음)')
    : '재건축: Step 2에서 사용승인일을 얻으면 자동 선택합니다. 경과연수 + (90 − 연소자 나이)가 40년을 넘으면 향후 가능성 높음(참고 기준).');
  var amount = inp.cost.input_mode === 'AMOUNT';
  colShow('col_costSelfWrap', !amount);
  colShow('col_costAdjWrap', amount);
  if (amount) {
    var c = colCost15(inp.cost.collateral_amount, inp.as_of);
    colHtml('col_costInfo', '설정금액 ' + col15Won(inp.cost.collateral_amount) + '원 → 예상 실부담액 ' + col15Won(c.total) + '원 (' + c.cost_class + ')');
    Array.prototype.forEach.call($('col_costAdj').options, function(o) { o.disabled = !!o.value && col15ClassRank(o.value) <= col15ClassRank(c.cost_class); });
  } else colHtml('col_costInfo', 'Step 4에서 예상연금을 산출하면 설정금액으로 자동 계산합니다. 산출할 수 없을 때만 고객 평가를 받으세요.');
  var lu = S.luTitle ? 'Step 2 정비구역 조회(참고): ' + S.luTitle : 'Step 2 정비구역 조회 결과가 없습니다. 참고만 하고 상담원이 확인하세요.';
  colHtml('col_luRef', colEsc(lu));
  colHtml('col_n9', colEsc(col15Fmt(COL15_NOTICE.N9.text, { gradeA: res.grade === 'A' }, {})));

  colHtml('colBase', '주택가격 ' + (sc.price ? sc.price.toLocaleString('ko-KR') + '원' : '미입력') +
    ' · ' + colEsc(colVal('house_type') || '유형 미선택') +
    ' · 사용승인 ' + (sc.appr || '미조회') + ' · 판정 기준일 ' + inp.as_of);
  colHtml('colResult', colResultHtml(view));

  // 선택 버튼
  document.querySelectorAll('[data-col-pick]').forEach(function(b) {
    var v = b.getAttribute('data-col-pick');
    b.disabled = view.allowed.indexOf(COL_METHOD[v]) < 0;
    b.classList.toggle('active', S.col.pick === v);
  });
  colHtml('colWhy', colWhyBlocked(view));
  colShow('col_genWrap', view.decided && res.grade === 'A' && view.allowed.indexOf('저당권') < 0);

  // 선택 뒤 절차
  var m = view.method, out = view.out;
  colShow('colFlow', !!S.col.pick);
  if (S.col.pick) {
    var recM = /^TRUST/.test(res.recommendation) ? '신탁' : (res.recommendation === 'MORTGAGE_SELECTABLE' ? null : '저당권');
    var needOvr = recM !== null && m !== recM;
    colShow('col_ovrWrap', needOvr);
    if (needOvr) {
      Array.prototype.forEach.call($('col_ovr').options, function(o) { o.hidden = o.disabled = !!o.value && COL_OVR_DIR[m].indexOf(o.value) < 0; });
    }
    colShow('col_ovrNoteWrap', needOvr && colVal('col_ovr') === 'OVR_OTHER');
    var again = out.customer.filter(function(n) { return (m === '저당권' ? COL_ONLY_T : COL_ONLY_M).indexOf(n.id) < 0; });
    colHtml('col_again', '<b>' + colEsc(COL_PICK_NAME[S.col.pick]) + '에서 다시 확인할 고지</b>' + colList(again.map(function(n) { return colEsc(n.title); })));
    var cf = out.confirmation, showForm = !!(cf && cf.form && cf.required_for.indexOf(m) >= 0);
    colShow('col_formWrap', showForm);
    if (showForm) colHtml('col_formText', '<h5>' + colEsc(cf.title) + '</h5><p>' + colEsc(cf.text) + '</p>');
    for (var i = 0; i < 4; i++) {
      var line = cf && cf.plan_lines[i];
      colShow('col_planWrap' + i, !!line);
      colHtml('col_planText' + i, line ? colEsc(line) + ' <span class="col-tag">문구 초안</span>' : '');
    }
  }
  var msg = $('colPickMsg');
  if (blocked) { msg.className = 'banner warn'; msg.textContent = blocked; }
  else if (S.col.resetNote) { msg.className = 'banner warn'; msg.textContent = '입력이 바뀌어 이전 선택과 확인 체크를 지웠습니다. 다시 선택해 주세요.'; }
  else if (S.col.pick && view.todo.length) { msg.className = 'banner warn'; msg.textContent = '아직 신청서에 넣지 않았습니다. 남은 일: ' + view.todo.join(' / '); }
  else if (S.col.pick) { msg.className = 'banner info'; msg.textContent = '최종 선택 : ' + COL_PICK_NAME[S.col.pick] + ' (신청서의 담보제공방식에 반영했습니다)'; }
  else { msg.className = ''; msg.textContent = ''; }
  if (S.col.pick) S.col.resetNote = false;

  var printable = view.decided && res.status !== 'MANUAL_REVIEW';
  $('colPrintCustomer').disabled = !printable;
  $('colPrintStaff').disabled = !(view.decided || res.status === 'MANUAL_REVIEW');
}

/* ---------- 인쇄 ---------- */
/* forStaff=false: 고객용(결과·고지·확인서). true: 상담 기록용(입력·사유·상담원 유의사항 포함) */
function colPrintHtml(view, forStaff) {
  var res = view.res, out = view.out, inp = view.inp, h = [];
  h.push('<h1>' + (forStaff ? '담보제공방식 상담 기록 (직원용)' : '담보제공방식 안내 및 확인') + '</h1>');
  h.push('<p>판정 기준일 ' + inp.as_of + ' · 규칙 버전 ' + colEsc(res.rule_version) + (res.provisional ? ' · <b>잠정(서류 확인 전)</b>' : '') + '</p>');
  var title = !forStaff && res.recommendation ? (res.provisional ? '잠정 — 서류 확인 후 재판정 / ' : '') + COL15_CFG.display[res.recommendation] : res.display_guide;
  h.push('<h2>' + colEsc(title) + '</h2>');
  h.push('<p>선택: ' + colEsc(S.col.pick ? COL_PICK_NAME[S.col.pick] + (view.todo.length ? ' (확인 미완료, 신청서 미반영)' : '') : '선택 전') + '</p>');
  if (out.customer.length) h.push('<h2>알려 드리는 내용</h2>');
  out.customer.forEach(function(n) { h.push('<h3>' + colEsc(n.title) + '</h3><p>' + colEsc(n.text) + '</p>'); });
  h.push('<div class="col-keep">');
  var cf = out.confirmation, showForm = !!(cf && cf.form && (!view.method || cf.required_for.indexOf(view.method) >= 0));
  if (cf && (showForm || cf.plan_lines.length)) {
    var mark = function(id) { return view.method && $(id).checked ? '☑' : '☐'; };
    h.push('<h2>' + colEsc(showForm ? cf.title : '계획 확인서') + '</h2>');
    if (showForm) h.push('<p>' + colEsc(cf.text) + '</p><p>' + mark('col_ckForm') + ' 위 내용을 확인했습니다.</p>');
    cf.plan_lines.forEach(function(l, i) { h.push('<p>' + mark('col_ckPlan' + i) + ' ' + colEsc(l) + '</p>'); });
  }
  var signable = !res.provisional && !!view.method && !view.todo.length;
  if (!forStaff && !signable) h.push('<p><b>안내용입니다. 서명을 받지 않습니다.</b> 확인할 내용이 남아 있습니다.</p>');
  if (!forStaff && signable) h.push('<p class="col-sign">　　　　년　　월　　일<br><br>신청인 성명　　　　　　　　　(서명)<br><br>배우자 성명　　　　　　　　　(서명)<br><br>상담직원 성명　　　　　　　　(서명)</p>');
  h.push('</div>');
  if (forStaff) {
    h.push('<h2>판정 기록</h2>');
    h.push('<p>등급 ' + colEsc(res.grade || '-') + ' · 케이스 ' + colEsc(res.case_id || '-') + ' · 결과 ' + colEsc(res.recommendation || res.status) + ' · 근거 ' + colEsc(res.basis || '-') +
      (res.cost_amount != null ? ' · 설정비용 ' + col15Won(res.cost_amount) + '원' : '') + (res.cost_class ? ' (' + res.cost_class + ')' : '') + '</p>');
    h.push(colList(res.reason_codes.map(function(c) { return colEsc(c + ' ' + (COL_REASON[c] || '')); })));
    if (res.override) h.push('<p>전환: ' + colEsc(res.override.from + ' → ' + res.override.to + ', ' + COL15_OVR[res.override.reason] + (res.override.note ? ' (' + res.override.note + ')' : '')) + '</p>');
    if (res.cost_adjust_reason) h.push('<p>비용 조정: ' + colEsc(COL15_OVR[res.cost_adjust_reason]) + '</p>');
    h.push('<p>고지 ' + colEsc(res.disclosures.join(', ') || '-') + ' · 유의사항 ' + colEsc(res.counselor_notes.join(', ') || '-') + ' · 경고 ' + colEsc(res.warnings.join(', ') || '-') + '</p>');
    h.push('<h2>입력값</h2><p class="col-raw">' + colEsc(JSON.stringify(res.input_snapshot)) + '</p>');
    if (out.warnings.length || out.counselor.length) h.push('<h2>상담원 유의사항</h2>' + colList(out.warnings.map(function(w) { return colEsc(w.text); }).concat(out.counselor.map(function(g) { return '<b>' + colEsc(g.id) + '</b> ' + colEsc(g.text); }))));
  }
  return h.join('');
}

function colPrint(forStaff) {
  colRefresh();
  var view = S.col.view;
  if (!view || !view.decided && view.res.status !== 'MANUAL_REVIEW') return;
  $('colPrintArea').innerHTML = colPrintHtml(view, forStaff);
  document.body.classList.add('col-printing');
  window.print();
}
function colPrintDone() {
  document.body.classList.remove('col-printing');
  $('colPrintArea').innerHTML = '';
}

function colInit() {
  var sec = $('colSec');
  if (!sec) return;
  S.col = { last: null, view: null, sig: null, pick: '', method: '', written: '', resetNote: false, blockedNote: '', reconKey: '', addrKey: '', hoKey: '', amount: 0, genClicked: false };

  var refresh = function() { if (typeof updateDocList === 'function') updateDocList(); else colRefresh(); };
  var onAny = function(e) {
    var t = e.target;
    if (t && t.id === 'col_genReq') S.col.genClicked = true;
    if (t && t.id === 'col_owner') {
      var rd = document.querySelector('input[name="ownership"][value="' + t.value + '"]');
      if (rd && !rd.checked) { rd.checked = true; rd.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    refresh();
  };
  sec.addEventListener('change', onAny);
  sec.addEventListener('input', onAny);
  // Step 1로 옮긴 담보방식 입력
  ['col_owner', 'col_q2', 'col_q3', 'col_q4', 'col_q5', 'col_lease', 'col_recon'].forEach(function(id) {
    var e = $(id);
    if (!e) return;
    e.addEventListener('change', onAny);
    e.addEventListener('input', onAny);
  });
  sec.querySelectorAll('[data-col-pick]').forEach(function(b) {
    b.addEventListener('click', function() {
      S.col.resetNote = false;
      S.col.blockedNote = '';
      S.col.pick = b.getAttribute('data-col-pick');
      refresh();
    });
  });
  $('colReload').addEventListener('click', refresh);
  $('colPrintCustomer').addEventListener('click', function() { colPrint(false); });
  $('colPrintStaff').addEventListener('click', function() { colPrint(true); });
  window.addEventListener('afterprint', colPrintDone);
  ['ownerBirth', 'spouseBirth', 'housePrc', 'house_type', 'sp_name', 'sp_ssn'].forEach(function(id) {
    var e = $(id);
    if (!e) return;
    e.addEventListener('input', refresh);
    e.addEventListener('change', refresh);
  });
  document.querySelectorAll('input[name="ownership"]').forEach(function(e) { e.addEventListener('change', function() { colRefresh(); }); });
  refresh();
}
