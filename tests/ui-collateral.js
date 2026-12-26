// Step 5 담보방식 화면 시험(jsdom). 요건정의서 v1.5 8절의 선택·차단·확인과 신청서 반영을 본다. 실패하면 종료코드 1. 실행: node ui-collateral.js
const { JSDOM, VirtualConsole } = require('jsdom');
const path = require('path');
const errs = [], vc = new VirtualConsole();
vc.on('jsdomError', e => errs.push(e.detail && e.detail.message || e.message));
vc.on('error', e => errs.push(String(e)));
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); } };
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + ' != ' + JSON.stringify(b));

async function open() {
  const stored = [];
  const dom = await JSDOM.fromFile(path.join(__dirname, '..', 'index.html'), {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'localStorage', { value: { getItem() { return null; }, setItem(k, v) { stored.push(k + '=' + v); }, removeItem() {} } });
      w.calls = [];
      w.fetch = u => { w.calls.push(String(u)); return Promise.reject(new Error('offline')); };
    }
  });
  const w = dom.window, d = w.document;
  await new Promise(r => setTimeout(r, 1500));
  w.printed = 0; w.print = () => { w.printed++; };
  const $ = id => d.getElementById(id);
  const fire = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
  const set = (id, v) => { const e = $(id); e.value = v; fire(e, 'input'); fire(e, 'change'); };
  const check = (id, on = true) => { const e = $(id); e.checked = on; fire(e, 'input'); fire(e, 'change'); };
  const btn = v => d.querySelector('[data-col-pick="' + v + '"]');
  const pick = v => btn(v).click();
  const off = () => ['근저당권', '신탁(포괄)', '신탁(개별)'].map(v => btn(v).disabled);
  const shown = id => { for (let e = $(id); e; e = e.parentElement) if (e.style && e.style.display === 'none') return false; return true; };
  const result = () => $('colResult').textContent.replace(/\s+/g, ' ');
  const applied = () => $('collateral_type').value;
  const msg = () => $('colPickMsg').textContent;
  return { w, d, $, set, check, pick, off, shown, result, applied, msg, stored };
}
/* 가족 구성 입력. kind: A(무자녀 부부) B(한쪽 자녀) C(공동자녀) */
function family(p, kind) {
  p.set('ownerBirth', '540101'); p.set('spouseBirth', '580101'); p.set('house_type', '아파트'); p.set('housePrc', '300000000');
  if (kind === 'A') { p.set('col_q2', 'N'); p.set('col_q3', 'N'); }
  else { p.set('col_q2', 'Y'); p.set('col_q3', 'Y'); p.set('col_q4', kind === 'B' ? 'Y' : 'N'); p.set('col_q5', 'N'); }
}
function prefs(p, own = 'NOT_IMPORTANT', lease = 'NONE') { p.set('col_own', own); p.set('col_lease', lease); p.set('col_recon', 'LOW'); }
function pension(p, setAmount, price = 300000000) {
  p.w.S.pensionRes = { housePrc: price, rows: [], guarantee: { setAmount } };
  p.w.S.pensionKey = p.w.colPensionKey();
  p.w.updateDocList();
}

(async () => {
  let p = await open();
  eq('초기: 버튼 모두 잠김', p.off(), [true, true, true]);
  p.set('collateral_type', '근저당권');
  eq('판정 전에는 신청서 목록에서도 못 고름', p.applied(), '');

  family(p, 'C');
  ok('배우자 입력 → 배우자 자녀·소유형태 표시', p.shown('col_q3Wrap') && p.shown('col_ownerWrap') && p.shown('col_q4Wrap'));
  ok('Step 1에 있음', !p.$('colSec').contains(p.$('col_q2')) && !p.$('colSec').contains(p.$('col_lease')));
  ok('B·C는 선호를 물음', /입력 필요/.test(p.result()), p.result().slice(0, 80));
  prefs(p); p.set('col_costSelf', '낮음');
  ok('C 결과', p.result().includes('저당권 권장 / 신탁 선택 가능'), p.result().slice(0, 80));
  eq('C: 모두 선택 가능', p.off(), [false, false, false]);

  p.pick('근저당권');
  eq('재확인 체크 전에는 반영 안 함', p.applied(), '');
  p.check('col_ckNotice');
  eq('반영', p.applied(), '근저당권');
  ok('필요서류 갱신(저당권: 납세증명서 없음)', !p.$('doc-list-table').textContent.includes('지방세 납세증명서'));
  p.set('col_own', 'IMPORTANT');
  eq('입력이 바뀌면 선택 초기화', [p.applied(), p.$('col_ckNotice').checked], ['', false]);
  ok('초기화 안내', p.msg().includes('다시 선택'), p.msg());

  p.pick('신탁(개별)'); p.check('col_ckNotice');
  eq('권장과 다르면 사유 필요', p.applied(), '');
  ok('전환 사유 칸', p.shown('col_ovrWrap') && p.msg().includes('전환 사유'), p.msg());
  eq('방향에 맞는 사유만', [...p.$('col_ovr').options].filter(o => o.value && !o.disabled).map(o => o.value), ['OVR_SPOUSE', 'OVR_BENEFICIARY', 'OVR_OTHER']);
  p.set('col_ovr', 'OVR_OTHER');
  eq('기타는 기재 필요', p.applied(), '');
  p.set('col_ovrNote', '고객 요청');
  eq('기재하면 반영', p.applied(), '신탁(개별)');
  ok('신탁: 납세증명서 포함', p.$('doc-list-table').textContent.includes('지방세 납세증명서'));

  // 비용: Step 4 설정금액
  p.set('col_own', 'NOT_IMPORTANT');
  pension(p, 1000000000);
  ok('설정금액 → 높음 → 신탁 권장', p.result().includes('신탁 권장') && p.$('col_costInfo').textContent.includes('1,200,000') === (p.w.colToday() <= '2027-12-31'), p.$('col_costInfo').textContent);
  eq('비용이 바뀌어 초기화', p.applied(), '');
  p.set('housePrc', '310000000');
  ok('주택가격이 바뀌면 옛 설정금액을 쓰지 않음', p.shown('col_costSelfWrap') && !p.shown('col_costAdjWrap'));

  // B: 확인서
  p = await open(); family(p, 'B'); prefs(p); p.set('col_costSelf', '낮음');
  ok('B 선택 가능', p.result().includes('신탁 우선 안내 / 저당권 선택 가능'), p.result().slice(0, 80));
  p.pick('근저당권'); p.check('col_ckNotice');
  ok('확인서 필요', p.shown('col_formWrap') && p.applied() === '' && p.$('col_formText').textContent.includes('이 내용을 설명받았습니다'));
  p.check('col_ckForm');
  eq('확인 후 반영', p.applied(), '근저당권');
  p.pick('신탁(포괄)');
  eq('방식을 바꾸면 체크 초기화', [p.applied(), p.$('col_ckNotice').checked, p.$('col_ckForm').checked], ['', false, false]);
  p.check('col_ckNotice');
  eq('신탁은 확인서 없이 반영', [p.applied(), p.shown('col_formWrap')], ['신탁(포괄)', false]);

  // A: 차단 (버튼·신청서 목록)
  p = await open(); family(p, 'A');
  ok('사용승인일이 없으면 A등급도 재건축 확인 필요', p.result().includes('재건축 진행 여부') && p.off().every(Boolean), p.result());
  p.set('col_recon', 'LOW');
  ok('A 결과', p.result().includes('신탁방식으로만 가입') && p.result().includes('저당권 차단 근거 확인 전'));
  eq('A: 저당권 잠김', p.off(), [true, false, false]);
  p.set('collateral_type', '근저당권');
  eq('A: 신청서 목록에서 저당권 차단', p.applied(), '');
  ok('차단 안내', p.msg().includes('선택할 수 없어'), p.msg());
  p.set('collateral_type', '신탁(포괄)');
  p.check('col_ckNotice');
  eq('A: 목록에서 신탁 선택', p.applied(), '신탁(포괄)');

  // 잠정
  p = await open(); family(p, 'C'); p.set('col_q2', 'UNKNOWN'); prefs(p); p.set('col_costSelf', '낮음');
  p.pick('신탁(포괄)'); p.check('col_ckNotice');
  ok('잠정은 반영 안 함', p.applied() === '' && p.result().includes('잠정'), p.msg());

  // 임대차 (Step 1)
  p = await open(); family(p, 'C'); p.set('col_own', 'NOT_IMPORTANT'); p.set('col_recon', 'LOW'); p.set('col_costSelf', '낮음');
  ok('임대차 미입력 → 입력 필요', /입력 필요.*임대차/.test(p.result()), p.result().slice(0, 80));
  p.set('col_lease', 'NOW');
  ok('현재 임대 중 → 신탁만', p.result().includes('신탁방식만 가능') && p.off()[0] && !p.off()[1], p.result().slice(0, 80));
  ok('저당권 불가 사유 표시', p.$('colWhy').textContent.includes('현재 임대 중'));
  p.set('col_lease', 'PLAN');
  ok('임대가능성 있음 → 보증금 임대 계획(신탁 쪽), 저당권도 가능', !p.off()[0] && p.result().includes('임대가능성 있음 → 신탁 쪽'), p.result().slice(0, 160));

  // 재건축 자동 선택 (규정 아닌 이용자 기준: 경과연수 + (90 − 연소자 나이) > 40)
  p = await open(); family(p, 'C'); prefs(p); p.set('col_costSelf', '낮음');
  ok('사용승인일 없을 때 안내', p.$('col_reconHint').textContent.includes('40년'));
  p.w.S.bld = { useAprDay: '20100101' }; p.w.updateDocList();
  eq('2010년 승인, 연소자 68세 → 38년 → 낮음', p.$('col_recon').value, 'LOW');
  p.w.S.bld = { useAprDay: '20000101' }; p.w.updateDocList();
  eq('2000년 승인 → 48년 → 높음', p.$('col_recon').value, 'AGED');
  ok('근거 표시', p.$('col_reconHint').textContent.includes('= 48년') && p.result().includes('미진행(향후 가능성 높음)'), p.$('col_reconHint').textContent);
  ok('사용승인일이 있으면 사용승인일 없음 경고를 내지 않음', !p.result().includes('사용승인일이 없어'));
  p.set('col_recon', 'LOW');
  ok('자동 선택 뒤 직접 바꾸면 유지(30년 자동 상향 없음)', p.$('col_recon').value === 'LOW' && p.result().includes('미진행(향후 가능성 낮음)'), p.result().slice(0, 200));
  p.set('col_recon', 'PLANNED'); p.w.S.bld = { useAprDay: '20050101' }; p.w.updateDocList();
  eq('진행중은 자동으로 바꾸지 않음', p.$('col_recon').value, 'PLANNED');

  // 인쇄
  p = await open(); family(p, 'B'); prefs(p); p.set('col_costSelf', '낮음'); p.pick('근저당권'); p.check('col_ckNotice'); p.check('col_ckForm');
  p.$('colPrintCustomer').click();
  let t = p.$('colPrintArea').textContent;
  ok('고객용 인쇄', p.w.printed === 1 && p.d.body.classList.contains('col-printing') && t.includes('☑') && t.includes('(서명)'));
  ok('고객용에는 상담원 유의사항·내부 코드가 없음', !/상담원|G1|G2|입력값|케이스/.test(t));
  p.w.dispatchEvent(new p.w.Event('afterprint'));
  eq('인쇄 뒤 정리', [p.d.body.classList.contains('col-printing'), p.$('colPrintArea').innerHTML], [false, '']);
  p.$('colPrintStaff').click(); t = p.$('colPrintArea').textContent;
  ok('직원용 인쇄', t.includes('판정 기록') && t.includes('상담원 유의사항') && t.includes('입력값'));
  p.w.dispatchEvent(new p.w.Event('afterprint'));

  /* ---- 6단계 검토에서 나온 것 ---- */
  // 생년월일이 바뀌면 옛 설정금액을 쓰지 않는다
  p = await open(); family(p, 'C'); prefs(p); pension(p, 1000000000); p.pick('신탁(포괄)'); p.check('col_ckNotice');
  eq('설정금액으로 반영', p.applied(), '신탁(포괄)');
  p.set('ownerBirth', '700101');
  ok('나이가 바뀌면 다시 산출해야 함', p.applied() === '' && p.shown('col_costSelfWrap') && !p.shown('col_costAdjWrap'));
  // 숨겨진 비용 답이 되살아나지 않는다
  p = await open(); family(p, 'C'); prefs(p); p.set('col_costSelf', '낮음'); pension(p, 500000000); p.set('col_costAdj', '높음');
  p.set('housePrc', '310000000');
  eq('자기평가·조정 지움', [p.$('col_costSelf').value, p.$('col_costAdj').value], ['', '']);
  // 주택 조회를 다시 시작하면 선택이 남지 않고, 주소가 바뀌면 그 주택의 답을 지운다
  p = await open(); p.w.S.addr = { roadAddr: '가', jibunAddr: '1' }; family(p, 'C'); prefs(p); p.set('col_costSelf', '낮음'); p.pick('근저당권'); p.check('col_ckNotice');
  p.set('col_recon', 'PLANNED'); p.pick('근저당권'); p.check('col_ckNotice');
  eq('반영 상태', p.applied(), '근저당권');
  p.w.resetUnit();
  eq('조회 초기화 즉시 선택 해제', p.applied(), '');
  p.w.S.addr = { roadAddr: '나', jibunAddr: '2' }; p.w.updateDocList();
  eq('주소 변경: 주택 관련 답 지움', ['col_recon', 'col_costSelf'].map(i => p.$(i).value), ['', '']);
  // 늦게 온 이전 주소의 건축물대장 응답
  p = await open();
  {
    const gates = {}, W = p.w;
    W.api = u => u.indexOf('/api/bld/dongs') === 0 ? new W.Promise(r => { gates[/ADDR_A/.test(decodeURIComponent(u)) ? 'a' : 'b'] = r; }) : new W.Promise(() => {});
    const A = { roadAddr: 'ADDR_A', roadAddrPart1: 'ADDR_A', jibunAddr: 'A', admCd: '1', bun: '1', ji: '0', platGbCd: '0' };
    W.pickAddr(A); W.pickAddr(Object.assign({}, A, { roadAddr: 'ADDR_B', roadAddrPart1: 'ADDR_B', jibunAddr: 'B' }));
    gates.b({ dongs: [], useAprDay: '20150101' }); gates.a({ dongs: [], useAprDay: '19800101' });
    await new Promise(r => setTimeout(r, 30));
    eq('늦은 응답은 버림', W.S.bld && W.S.bld.useAprDay, '20150101');
  }
  // 배우자 없음은 자동 판단, 소유형태는 신청서와 연동
  p = await open(); p.set('ownerBirth', '540101'); p.set('house_type', '아파트'); p.set('housePrc', '300000000'); p.set('col_q2', 'N');
  ok('배우자 입력 없음 → 배우자 없음, 배우자 질문·소유형태 숨김', !p.shown('col_q3Wrap') && !p.shown('col_ownerWrap') && !p.shown('col_q4Wrap') && !p.result().includes('배우자'), p.result().slice(0, 80));
  family(p, 'C'); prefs(p); p.set('col_costSelf', '낮음');
  p.set('col_owner', '공동');
  ok('소유형태 공동 → 신청서 소유구분 공동', p.d.querySelector('input[name="ownership"]:checked').value === '공동');
  ok('공동소유 안내', p.result().includes('부부 공동소유'), p.result().slice(-200));
  // 고객용 인쇄: 확인이 남았거나 잠정이면 서명란 없음, 내부 코드 없음
  p.pick('신탁(포괄)'); p.check('col_ckNotice'); p.$('colPrintCustomer').click(); t = p.$('colPrintArea').textContent;
  ok('미완료 선택: 서명란·내부 코드 없음', !t.includes('(서명)') && !/override|입력 필요/.test(t) && t.includes('서명을 받지 않습니다'), t.slice(0, 120));
  p.w.dispatchEvent(new p.w.Event('afterprint'));
  p.set('col_q2', 'UNKNOWN'); p.pick('신탁(포괄)'); p.check('col_ckNotice'); p.$('colPrintCustomer').click();
  ok('잠정: 서명란 없음', !p.$('colPrintArea').textContent.includes('(서명)'));
  p.w.dispatchEvent(new p.w.Event('afterprint'));
  // A등급 세대이음 요청 기록
  p = await open(); family(p, 'A'); p.set('col_recon', 'LOW'); p.check('col_genReq');
  ok('세대이음 거절 안내', p.result().includes('세대이음 목적의 저당권 전환을 받지 않습니다'));
  p.$('colPrintStaff').click();
  ok('직원용 기록에 남음', p.$('colPrintArea').textContent.includes('A_GENERATION_BLOCKED'));
  p.w.dispatchEvent(new p.w.Event('afterprint'));

  ok('저장·전송 없음', !p.stored.some(s => /col|q[1-5]|collateral/i.test(s)) && !p.w.calls.some(u => /col|collat/i.test(u)), JSON.stringify([p.stored, p.w.calls]));
  const real = errs.filter(e => !/fonts\.googleapis/.test(e));
  ok('스크립트 오류 없음', real.length === 0, JSON.stringify(real.slice(0, 5)));
  console.log('통과 ' + pass + ' 실패 ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('실패', e); process.exit(1); });
