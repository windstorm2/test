/* js/collateral-text.js — 담보제공방식 추천 고지·유의사항·확인서 문구 (요건정의서 v1.5 7절·8.3·9.3, 처리계획 3단계)
 * - 순수 함수. DOM·저장소·네트워크·현재 시각을 쓰지 않는다. 고객 입력값을 저장·전송하지 않는다.
 * - 엔진(js/collateral-v15.js)이 돌려준 결과(res)를 받아 화면에 보일 문구를 만든다. 엔진은 ID만 정한다.
 * - 빌드 도구·import/export 금지. 전역 var·함수 선언(col15·COL15 접두)이라 script 태그로 불러온다.
 * - index.html에서 collateral.js 앞에 불러온다. 4단계 전에는 화면에서 호출하지 않는다(화면 동작에 영향 없음).
 *
 * 문구 서식
 *   {앞 / 뒤}            q1=N이면 앞, q1=Y이면 뒤
 *   [[조건: 문장]]        조건이 참일 때만 문장을 넣는다. [[조건: 문장 || 다른 문장]] 은 거짓일 때 뒤 문장
 *   [[!조건: 문장]]       조건이 거짓일 때만
 *   {$이름}               값 치환(COL15_VARS_NAMES)
 * 조건 이름: q1Y q1N joint(q1=Y이고 부부 공동소유) hasM(저당권 허용) hasT(신탁 허용) gradeA costKnown relief(감면 적용 중) reconKnown(재건축 값이 정해짐)
 * 내부 출처 번호(①~⑳)는 문구에 넣지 않으며, 만들어진 문구에서도 한 번 더 지운다.
 */
var COL15_CTX_NAMES = ['q1Y', 'q1N', 'joint', 'hasM', 'hasT', 'gradeA', 'costKnown', 'relief', 'reconKnown'];
var COL15_VARS_NAMES = ['cost', 'costNoRelief', 'reliefEnd', 'agedYears', 'reason'];

/* 요건정의서가 가려져 있거나 원문 확인이 필요한 문구. 화면에서 "확인 전" 표시를 붙일지 4단계에서 정한다. */
var COL15_TEXT_PENDING = {
  'N6': 'N6 신탁 세금 지원 문구: 요건 7.2는 "공사가 지원", 기존 요건정의 6.6-5는 "예산 범위에서 지원 가능". 확정 전 원문 확인.',
  'N9': 'N9 재산세 납세의무자(위탁자): 지방세법 제107조 원문 대조 필요(요건 10.2).',
  'N4': 'N4 귀속권리자 변경 규칙: 공사 내규(신탁계약서 제28조 제6항 등) 미확인(요건 10.2).',
  'CONFIRM_PLAN_LINE': '확인서 계획 제약 한 줄(D6 (나))은 요건에 문구가 없어 작업자가 만든 초안. 소관부서 확인 필요.'
};

var COL15_NOTICE = {
  'N1': { title: '신탁방식으로만 가입하는 이유', text:
    '{$reason} {가입자가 / 부부가 모두} 사망한 뒤 상속인을 확정하고 상속등기를 하기가 어렵거나 오래 걸릴 수 있고, 그만큼 주택 처분과 정산도 늦어집니다. 신탁방식은 미리 지정한 귀속권리자에게 정산하므로 상속등기가 필요 없습니다. 그래서 이 가족 구성에서는 신탁방식으로만 가입합니다. [[q1Y: 신탁방식에서는 가입자가 먼저 사망해도 배우자가 자녀 동의 없이 연금을 이어받습니다.]]' },
  'N1-S': { title: '신탁 이용 불가 주택 — 저당권방식으로 진행할 때 알아둘 점', text:
    '신탁방식을 이용할 수 없는 주택이어서 저당권방식으로 진행합니다. {가입자가 / 부부가 모두} 사망한 뒤 상속인 확인과 상속등기에 시간이 걸려 정산이 늦어질 수 있습니다. [[q1Y: 또 가입자가 먼저 사망하면 배우자가 연금을 이어받기 어려울 수 있습니다. 이어받으려면 6개월 안에 자녀 등 공동상속인의 동의를 받아 주택 소유권을 모두 넘겨받아야 하고, 이어받지 못하면 연금이 중단되고 대출금 상환을 요구받으며, 갚지 못하면 주택이 처분될 수 있습니다.]] [[joint: 배우자가 먼저 사망한 경우에도 배우자 지분에 같은 절차가 필요합니다.]] 이 내용을 설명받았습니다.' },
  'N2': { title: '저당권방식에서 배우자가 연금을 이어받기 어려울 수 있습니다', text:
    '저당권방식에서는 가입자가 사망하면 배우자가 연금을 이어받지 못할 수 있습니다. 이어받으려면 6개월 안에 자녀 등 공동상속인의 동의를 받아 주택 소유권을 모두 넘겨받고 채무인수를 마쳐야 합니다. 부부 중 한쪽에게만 있는 자녀가 있으면 특히 어려울 수 있고, 먼저 사망한 자녀가 있으면 그 배우자와 자녀도 동의 대상입니다. 이어받지 못하면 연금이 중단되고 대출금 상환을 요구받으며, 갚지 못하면 주택이 처분되어 배우자가 집을 떠나야 할 수 있습니다. [[joint: 배우자가 먼저 사망한 경우에도 배우자 지분에 같은 절차가 필요합니다.]] [[hasT: 신탁방식은 동의 없이 배우자가 이어받습니다.]] 이 내용을 설명받았습니다.' },
  'N3': { title: '저당권방식에서 가입자가 사망하면', text:
    '저당권방식에서 가입자가 사망하면, 배우자가 연금을 이어받으려면 6개월 안에 자녀 등 공동상속인의 동의를 받아 주택 소유권을 모두 넘겨받고 채무인수를 마쳐야 합니다. 자녀가 모두 상속을 포기하면 배우자가 혼자 상속받습니다. 먼저 사망한 자녀가 있으면 그 배우자와 자녀도 동의 대상입니다. 이어받지 못하면 연금이 중단되고 대출금 상환을 요구받습니다. [[joint: 배우자가 먼저 사망한 경우에도 배우자 지분에 같은 절차가 필요합니다.]] [[hasT: 신탁방식은 동의 없이 배우자가 이어받습니다.]]' },
  'N3-B': { title: '저당권방식에서 가입자가 사망하면', text:
    '저당권방식에서 가입자가 사망하면 상속인이 주택을 처분(경매 또는 공사 동의를 받은 임의매각)하거나 대출금을 갚아 정산합니다. 상속인이 많거나 연락이 어려우면 정산이 늦어질 수 있습니다. [[hasT: 신탁방식은 미리 지정한 귀속권리자에게 정산합니다.]]' },
  'N4': { title: '신탁방식에서 사망 후 처리', text:
    '신탁방식에서는 {가입자가 / 부부가 모두} 사망한 뒤 공사가 주택을 처분해 정산하고, 남은 돈은 계약에서 지정한 귀속권리자에게 줍니다. 상속등기는 필요 없습니다. [[q1Y: 가입자가 먼저 사망하면 배우자가 사후수익자로서 자녀 동의 없이 연금을 이어받고 계속 거주합니다.]] 귀속권리자 지위는 상속되지 않습니다. 지정된 자녀가 먼저 사망하면 그 몫은 다른 귀속권리자에게 나뉘고, 그 자녀의 자녀에게 넘어가지 않습니다(다시 지정해야 함). 계약 당시 이미 사망한 자녀의 자녀(손자녀)는 포괄지정에 들어가지 않으므로, 받게 하려면 개별지정과 공사 동의가 필요합니다. [[q1Y: 귀속권리자는 공사 동의를 받아 바꿀 수 있고, 배우자는 지정된 귀속권리자가 모두 사망하거나 포기한 경우에만 바꿀 수 있습니다. || 귀속권리자는 공사 동의를 받아 바꿀 수 있습니다.]] 귀속권리자가 모두 없으면 상속인에게 돌아갈 수 있습니다. 가족관계나 주소가 바뀌면 공사에 신고해야 합니다. 유류분 문제는 따로 생길 수 있습니다.' },
  'N5': { title: '다시 상담이 필요한 경우와 방식 변경', text:
    '혼인·이혼, 자녀의 출생·입양·사망, 자녀의 국적·거주 상태, 임대·재건축 계획이 바뀌면 다시 상담해 주세요. 담보제공방식은 이용 중에도 바꿀 수 있고, 바꿔도 월지급금과 보증료는 변하지 않습니다(등기 비용은 따로 듭니다).' },
  'N6': { title: '근저당권 설정비용', text:
    '저당권방식은 근저당권을 설정할 때 등록면허세와 지방교육세를 고객이 냅니다. [[costKnown: 예상 금액은 약 {$cost}원입니다.]] [[relief: 등록면허세 50% 감면({$reliefEnd}까지)을 적용한 금액이며, 감면이 끝나거나 기준이 바뀌면 달라집니다.]] [[hasT: 신탁방식은 현재 이 세금을 공사가 지원합니다.]]' },
  'N7-a': { title: '재건축 진행 예정 — 신탁방식', text:
    '신탁방식에서는 공사가 등기상 소유자여서 재건축·재개발 조합원이 될 수 없습니다. 사업이 진행되면 정해진 기한(투기과열지구 재건축은 조합설립인가 전, 그 밖의 사업은 대부분 관리처분계획인가 전)까지 저당권방식으로 바꾸거나 담보주택을 바꿔야 연금을 계속 받을 수 있습니다. 바꿀 때 근저당권 설정비용이 들 수 있고, 조합 이주비대출과 분담금 대출을 받지 못할 수 있습니다.' },
  'N7-b': { title: '사용승인 후 {$agedYears}년 경과 — 신탁방식', text:
    '이 건물은 사용승인 후 {$agedYears}년이 지나 앞으로 재건축 등이 추진될 수 있습니다. 신탁방식으로 이용하는 중에 사업이 추진되면 정해진 기한까지 저당권방식으로 바꿔야 연금을 계속 받을 수 있고, 그때 설정비용이 들 수 있습니다.' },
  'N7-c': { title: '재건축 — 저당권방식', text:
    '저당권방식으로 이용하는 중에 재건축 등이 진행되면, 조합원으로 참여하는 경우 철거·이주 기간에도 연금을 계속 받습니다. 참여 서류를 내야 하고, 분양신청을 하지 않거나 철회한 경우, 분양대상에서 빠진 경우, 입주권을 판 경우에는 연금이 정지됩니다. 공사의 1순위 근저당권을 유지해야 해서 이주비대출을 받지 못할 수 있고, 분담금은 개별인출(대출한도의 최대 70%)로 낼 수 있습니다. 사업이 끝나면 새 주택으로 담보를 바꿉니다.' },
  'N8-a': { title: '보증금 있는 임대 — 신탁방식', text:
    '신탁방식에서는 보증금 있는 임대를 할 수 있습니다. 임대차마다 공사 동의를 받고 공사 양식 계약서를 씁니다. 보증금은 임차인이 공사 계좌에 직접 넣고 공사가 맡아 관리하므로 본인이 쓸 수 없고, 임대차가 끝날 때 정기예금 수준의 이자를 받습니다. 단독주택이 아니면 보증금 임대는 동시에 4건까지입니다. 월세는 본인이 받습니다.' },
  'N8-b': { title: '보증금 있는 임대 — 저당권방식', text:
    '저당권방식에서는 전세나 보증금 있는 월세(집 일부 포함)를 줄 수 없고, 주면 연금이 정지됩니다. 보증금 없는 월세만 가능합니다.' },
  'N8-c': { title: '보증금 없는 월세', text:
    '거주하면서 집 일부를 보증금 없이 월세로 줄 수 있습니다. [[hasM: 저당권방식은 임대 사실을 신고합니다.]] [[hasT: 신탁방식은 관련 서류를 냅니다.]] 집 전체를 임대하려면 입원·요양·자녀 봉양 등 실거주 예외 사유로 주민등록 이전 승인을 받아야 합니다. [[hasM: 저당권방식은 이때도 보증금 없는 월세만 가능합니다.]]' },
  'N9': { title: '신탁방식에서는 집 명의가 공사로 바뀝니다', text:
    '신탁방식에서는 주택의 등기상 소유자가 공사로 바뀝니다(신탁등기). 평생 거주하고 연금을 받을 권리는 그대로이고, 재산세도 본인이 냅니다. 중도에 해지하면 대출금을 갚고 신탁을 말소해 명의를 돌려받습니다. 명의가 공사에 있기 때문에 임대할 때 공사 동의와 공사 양식 계약서가 필요하고, 재건축 조합원이 될 수 없으며, 세대이음은 저당권방식에서만 가능합니다. [[gradeA: 지금 가족 구성에서는 저당권으로 바꿀 수 없어 세대이음을 이용할 수 없습니다(가족관계가 바뀌면 다시 판정).]]' }
};

/* 상담원 유의사항 (고객 고지 아님). 고객 화면·고객용 인쇄물에 넣지 않는다. */
var COL15_COUNSELOR = {
  'G1': { title: '단독소유 승계 사건', text:
    '단독소유에서는 소유자(가입자)가 먼저 사망할 때만 승계 사건이 생기고, 비소유 배우자가 먼저 사망하면 주택에는 변화가 없습니다. 케이스 8에서 한쪽 자녀가 비소유 배우자 쪽에만 있으면(8b) 실제 승계 위험은 케이스 9 수준이지만 등급은 B로 둡니다. 고객이 저당권을 고려하면 이 사정을 함께 설명합니다. 미입력이면 등기부로 소유형태를 확인합니다.' },
  'G2': { title: '대습상속인', text:
    '가족관계증명서에 먼저 사망한 자녀가 있으면 그 배우자(며느리·사위)와 자녀(손자녀)가 대습상속인으로 승계 협의에 들어옵니다. 생존 배우자와 혈연이 없어 한쪽 자녀와 같은 구조의 위험이지만 등급은 바꾸지 않습니다. 그 배우자가 재혼했으면 상속인이 아닙니다. 손자녀가 미성년이면 특별대리인이 필요할 수 있습니다. 해당하면 N2·N3의 해당 문장을 강조합니다.' },
  'G3': { title: 'A등급 + 재건축 진행예정', text:
    'A등급인데 정비사업이 진행 중입니다. 신탁으로 가입하면 전환 기한까지 저당권으로 바꿔야 연금이 유지되는데, A등급의 저당권 차단과 부딪힙니다. 처리 원칙이 정해지기 전에는 사업 단계와 일정을 확인하고 소관부서와 협의한 뒤 진행합니다.' },
  'G4': { title: '보증금 임대와 재건축의 상충', text:
    '보증금 임대는 신탁에서만, 정비사업 참여는 저당권에서만 할 수 있어 두 계획을 한 방식에서 함께 할 수 없습니다. 어느 계획이 더 확실하고 먼저인지 확인하고, 결과가 명의·비용 기준으로 정해졌음을 설명합니다. 신탁으로 보증금 임대를 하다가 정비사업이 진행되면, 전환 기한 전에 보증금을 돌려주고 저당권으로 바꿔야 합니다.' },
  'G5': { title: '신탁만 가능 + 재건축 진행예정', text:
    '저당권을 쓸 수 없는 사유(대부분 보증금 있는 임대차 유지)로 신탁만 가능한데 정비사업이 진행 중입니다. 전환 기한 전에 그 사유를 해소해야 저당권으로 바꿔 사업에 참여하고 연금을 유지할 수 있습니다. 보증금 반환 시점과 재원을 확인합니다.' },
  'G6': { title: '저당권만 가능 + 보증금 임대 계획', text:
    '신탁을 쓸 수 없는 주택이라 저당권만 가능한데 보증금 임대 계획이 있습니다. 저당권에서는 보증금 임대를 할 수 없으므로 보증금 없는 월세로 바꾸거나 계획을 접어야 합니다. 보증금 임대를 하면 연금이 정지됩니다.' },
  'G7': { title: '공동소유 승계', text:
    '공동소유에서는 누가 먼저 사망해도 사망자 지분의 승계가 필요합니다. 배우자가 먼저 사망하면 배우자 쪽 자녀(전혼 자녀 포함)가 협의 당사자가 됩니다. 한쪽에게만 있는 자녀를 양쪽 대칭으로 묻는 이유입니다. 신탁에서 배우자가 먼저 사망한 경우의 처리는 확인되지 않았으므로, 고객이 물으면 소관부서에 확인합니다.' }
};

/* 경고 코드(요건 9.3) 안내 문구. 상담원 화면용. */
var COL15_WARN = {
  PROVISIONAL_UNKNOWN: '서류를 확인하지 못한 질문이 있어 잠정 결과입니다. 서류를 확인한 뒤 다시 판정하고, 잠정 결과로는 약정하지 않습니다.',
  INACTIVE_INPUT_IGNORED: '해당하지 않는 질문에 값이 들어와 판정에서 제외했습니다.',
  RECON_AUTO_UPGRADED: '상담원은 재건축 가능성을 낮음으로 입력했지만 사용승인 후 {$agedYears}년이 지나 {$agedYears}년 경과로 올려 판정했습니다.',
  RECON_AUTO_UNAVAILABLE: '[[reconKnown: 사용승인일이 없어 상담원 입력값으로 판정했습니다. || 사용승인일이 없어 재건축 여부를 정할 수 없습니다.]] 건축물대장을 확인하세요.',
  OWNERSHIP_MISSING: '소유형태가 입력되지 않았습니다. 등기부로 확인하세요.',
  OWNERSHIP_OUT_OF_SCOPE: '부부 외 공동소유는 이 판정의 범위 밖입니다. 참고용 결과입니다.',
  PREF_CONFLICT_RENT_RECON: '보증금 임대 계획과 재건축 진행예정이 함께 있습니다. 두 계획은 한 방식에서 함께 할 수 없습니다. 상담원 유의사항 G4를 확인하세요.',
  A_RECON_CONFLICT: 'A등급인데 재건축이 진행 중입니다. 상담원 유의사항 G3을 확인하고 소관부서와 협의하세요.',
  TRUST_ONLY_RECON: '신탁만 가능한데 재건축이 진행 중입니다. 상담원 유의사항 G5를 확인하세요.',
  MORTGAGE_ONLY_RENT: '저당권만 가능한데 보증금 임대 계획이 있습니다. 보증금 임대는 할 수 없습니다. 상담원 유의사항 G6을 확인하세요.',
  A_GENERATION_BLOCKED: 'A등급에서는 세대이음 목적의 저당권 전환을 받지 않습니다(결정 전 기본안).',
  SELECTED_METHOD_NOT_ALLOWED: '고른 방식은 이 결과에서 선택할 수 없습니다. 이유를 안내하세요.',
  COST_ADJUSTED: '상담원이 비용 부담 구간을 올려 판정했습니다. 사유가 기록됩니다.',
  COST_RELIEF_SUNSET: '[[relief: 설정비용은 {$reliefEnd}까지 등록면허세 50% 감면을 적용한 금액입니다. 감면이 끝나면 같은 설정금액에 약 {$costNoRelief}원으로 늘어납니다(감면 연장 여부에 따라 다름). || 등록면허세 감면이 끝나 감면 없는 금액으로 계산했습니다(약 {$costNoRelief}원).]]'
};

/* 전환·조정 사유 코드(요건 8.2, 5.3) 표시 이름 */
var COL15_OVR = {
  OVR_GENERATION: '자녀가 주택연금을 이어받는 계획(세대이음)',
  OVR_SPOUSE: '배우자가 자녀 동의 없이 이어받기를 원함',
  OVR_BENEFICIARY: '잔여재산을 받을 사람을 지정하고 싶음',
  OVR_OTHER: '그 밖의 사유(직접 기재)',
  ADJ_COST_BURDEN: '비용 부담이 더 크다고 판단(상담원 조정)'
};

/* 확인서(요건 8.3). 본문은 같은 ID의 고지 문구를 쓴다. */
var COL15_CONFIRM = {
  'N1-S': { title: '고지확인서 (A등급 · 저당권방식)', noticeId: 'N1-S' },
  'N2': { title: '고지확인서 (B등급 · 저당권방식)', noticeId: 'N2' }
};
/* 확인서에 한 줄 덧붙이는 계획 제약 확인(처리계획 D6 (나)). 문구는 작업자 초안. */
var COL15_CONFIRM_PLAN = {
  MORTGAGE_ONLY_RENT: '저당권방식에서는 보증금 있는 임대를 할 수 없고, 하면 연금이 정지됨을 설명받았습니다.',
  PREF_CONFLICT_RENT_RECON: '보증금 임대(신탁에서만 가능)와 정비사업 참여(저당권에서만 가능)를 한 방식에서 함께 할 수 없음을 설명받았습니다.',
  TRUST_ONLY_RECON: '재건축이 진행되면 정해진 기한 전에 저당권 이용이 불가능한 사유를 해소해야 사업에 참여할 수 있음을 설명받았습니다.',
  A_RECON_CONFLICT: '재건축이 진행되면 신탁방식을 그대로 유지할 수 없는 시점이 올 수 있고, 지금 가족 구성에서 어떻게 처리할지는 아직 정해지지 않아 공사에 확인이 필요함을 설명받았습니다.'
};

var COL15_REASON_TEXT = {
  NO_CHILD: '자녀가 없는 쪽이 있어 상속인이 부모·형제자매·4촌 이내 친척까지 넓어집니다.',
  R3: '자녀 중 국적상실·외국국적·행방불명인 사람이 있어 서류 발급과 송달에 시간이 걸립니다.'
};

function col15Won(n) {
  var s = String(Math.round(n)), out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return s + out;
}
function col15DateKo(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? (m[1] + '. ' + parseInt(m[2], 10) + '. ' + parseInt(m[3], 10) + '.') : '';
}

/* 템플릿 처리. 처리 후 { } [[ ]] 같은 잔재는 시험이 잡는다. */
function col15Fmt(tpl, ctx, vars) {
  var s = String(tpl);
  s = s.replace(/\[\[(!?[A-Za-z0-9]+):\s*([\s\S]*?)\]\]/g, function (_, name, body) {
    var neg = name.charAt(0) === '!', key = neg ? name.slice(1) : name;
    var on = !!ctx[key]; if (neg) on = !on;
    var parts = body.split('||');
    return on ? parts[0] : (parts.length > 1 ? parts[1] : '');
  });
  s = s.replace(/\{\$(\w+)\}/g, function (_, k) {
    return (vars && vars[k] !== undefined && vars[k] !== null) ? String(vars[k]) : '\u0000' + k;
  });
  s = s.replace(/\{([^{}|$]+?) \/ ([^{}|]+?)\}/g, function (_, a, b) { return ctx.q1Y ? b : a; });
  s = s.replace(/\[[\u2460-\u2473](?:[,·]?[\u2460-\u2473])*\]/g, '');
  s = s.replace(/[ \t]{2,}/g, ' ').replace(/ +([.,])/g, '$1').replace(/^\s+|\s+$/g, '');
  return s;
}

function col15TextCtx(res) {
  var snap = (res && res.input_snapshot) || {};
  var al = (res && res.allowed_methods) || [];
  var cd = (res && res.cost_detail) || null;
  var q1Y = snap.q1 === 'Y';
  var ctx = {
    q1Y: q1Y, q1N: snap.q1 === 'N',
    joint: q1Y && snap.ownership === 'JOINT',
    hasM: al.indexOf('저당권') >= 0, hasT: al.indexOf('신탁') >= 0,
    gradeA: !!(res && res.grade === 'A'),
    costKnown: !!(res && res.cost_amount !== null && res.cost_amount !== undefined),
    relief: !!(cd && cd.relief_applied),
    reconKnown: !!(res && res.recon)
  };
  var years = (typeof COL15_CFG === 'object' && COL15_CFG && COL15_CFG.reconAgedYears) ? COL15_CFG.reconAgedYears : 30;
  var codes = (res && res.reason_codes) || [], rs = [];
  if (codes.indexOf('R1') >= 0 || codes.indexOf('R2') >= 0) rs.push(COL15_REASON_TEXT.NO_CHILD);
  if (codes.indexOf('R3') >= 0) rs.push(COL15_REASON_TEXT.R3);
  var vars = {
    cost: ctx.costKnown ? col15Won(res.cost_amount) : null,
    costNoRelief: (cd && cd.total_without_relief !== undefined) ? col15Won(cd.total_without_relief) : null,
    reliefEnd: cd ? col15DateKo(cd.relief_end) : null,
    agedYears: years,
    reason: rs.join(' ')
  };
  return { ctx: ctx, vars: vars };
}

/* 결과(res) → 화면용 문구. 엔진이 돌려준 ID 순서를 그대로 따른다. 문구가 없는 ID는 missing:true로 표시한다(시험에서 실패 처리). */
function colRender15(res) {
  var out = { status: res ? res.status : null, customer: [], counselor: [], warnings: [], confirmation: null, pending: [] };
  if (!res || res.status === 'ERROR') return out;
  var c = col15TextCtx(res);
  function addPending(id) { if (COL15_TEXT_PENDING[id] && out.pending.indexOf(id) < 0) out.pending.push(id); }
  (res.disclosures || []).forEach(function (id) {
    var n = COL15_NOTICE[id];
    if (!n) { out.customer.push({ id: id, title: '', text: '', missing: true }); return; }
    out.customer.push({ id: id, title: col15Fmt(n.title, c.ctx, c.vars), text: col15Fmt(n.text, c.ctx, c.vars) });
    addPending(id);
  });
  (res.counselor_notes || []).forEach(function (id) {
    var g = COL15_COUNSELOR[id];
    if (!g) { out.counselor.push({ id: id, title: '', text: '', missing: true }); return; }
    out.counselor.push({ id: id, title: g.title, text: col15Fmt(g.text, c.ctx, c.vars) });
  });
  (res.warnings || []).forEach(function (code) {
    var w = COL15_WARN[code];
    if (w === undefined) { out.warnings.push({ code: code, text: '', missing: true }); return; }
    out.warnings.push({ code: code, text: col15Fmt(w, c.ctx, c.vars) });
  });
  out.confirmation = colConfirm15(res);
  if (out.confirmation && out.confirmation.plan_lines.length) addPending('CONFIRM_PLAN_LINE');
  return out;
}

/* 확인서 본문. 확인서(N1-S·N2)도 계획 제약 줄도 없으면 null.
   D6 (나): 확인서가 없는 경우에도 계획 제약이 있으면 form:null 인 '계획 확인' 한 장을 만든다.
   form 확인은 required_for의 방식을 골랐을 때만, plan_lines 확인은 어느 방식을 골라도 받는다. */
function colConfirm15(res) {
  if (!res || res.status === 'ERROR') return null;
  var lines = [];
  (res.warnings || []).forEach(function (w) { if (COL15_CONFIRM_PLAN[w]) lines.push(COL15_CONFIRM_PLAN[w]); });
  if (!res.confirmation_form) {
    if (!lines.length || !res.recommendation) return null;
    return { form: null, title: '계획 확인서', required_for: [], required: null, text: '', plan_lines: lines, plan_lines_draft: true };
  }
  var def = COL15_CONFIRM[res.confirmation_form];
  if (!def) return { form: res.confirmation_form, title: '', text: '', plan_lines: [], missing: true };
  var c = col15TextCtx(res), n = COL15_NOTICE[def.noticeId];
  return {
    form: res.confirmation_form, title: def.title,
    required_for: (res.confirmation_required_for || []).slice(),
    required: res.confirmation_required,
    text: col15Fmt(n.text, c.ctx, c.vars),
    plan_lines: lines, plan_lines_draft: true
  };
}
