/*
 * js/landuse.js : Step 2 도시계획·정비사업 조회 (Worker /api/landuse, v6.19 이상)
 * 토지이용계획의 지정 여부는 사실로, 부산시 정비사업은 "후보"로만 보여 준다. 확정은 상담자가 한다.
 * 담보방식 추천 점수와 신청서에는 반영하지 않는다.
 * 함수 선언만 둡니다.
 */

function luEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return '&#' + c.charCodeAt(0) + ';'; });
}

function luNames(list) {
  return list.map(function(x) { return x.name + '(' + x.rel + ')'; }).join(', ');
}

/* 정비구역 지정은 확인됐는데 지번·건물명 일치 사업이 없을 때, 같은 동의 '진행 중' 사업 후보를 고른다.
   (위치 미표기 + area 매칭만 대상. 완료·해제 제외) */
function luGuess(items) {
  return items.filter(function(x) {
    return x.match === 'area' && x.phase !== 'done' && x.phase !== 'cancelled' && !x.location;
  });
}

/* 조회 결과 → 표시할 판정(계산만, 화면을 건드리지 않음) */
function luVerdict(r) {
  var lu = r.landUse || {}, bz = r.biz || {}, items = bz.items || [];
  if (lu.status !== 'ok') {
    return { cls: 'err', pill: 'fail', tag: '✗ 정비구역: 확인 불가', title: '정비구역 지정 여부를 확인하지 못했습니다',
      text: '지정이 없다는 뜻이 아닙니다. 아래 토지이음에서 직접 확인하세요.' };
  }
  var redev = lu.all.filter(function(x) { return x.kind === 'redev'; });
  var inside = redev.filter(function(x) { return x.rel !== '접함'; });
  var strong = items.filter(function(x) { return (x.match === 'lot' || x.match === 'name') && x.phase !== 'cancelled'; });
  var bizFail = bz.status === 'fail';

  if (inside.length) {
    var guess = strong.length ? [] : luGuess(items);
    var text;
    if (strong.length) {
      text = '아래 사업의 구역 안에 이 주택이 있는지 확인하세요.';
    } else if (guess.length === 1) {
      text = '정비구역 지정은 토지이용계획으로 확인됐습니다. 사업명은 같은 동의 진행 사업 1건(' + guess[0].name +
        ')으로 추정되나 지번 일치는 확인되지 않았습니다. 단계는 갱신이 늦을 수 있으니 토지이용계획확인서나 관할 구청에서 확인하세요.';
    } else if (guess.length > 1) {
      text = '정비구역 지정은 확인됐지만 같은 동에 진행 사업이 ' + guess.length + '건이라 사업명을 특정할 수 없습니다. 아래 후보를 참고해 관할 구청에 확인하세요.';
    } else if (bizFail) {
      text = '부산시 사업 단계는 조회하지 못했습니다. 관할 구청에 확인하세요.';
    } else if (bz.status === 'na') {
      text = '사업 단계 조회는 부산만 지원합니다. 관할 시·군·구청에 확인하세요.';
    } else {
      text = '지번이나 건물명이 일치하는 사업을 찾지 못했습니다. 사업명과 단계는 관할 구청에 확인하세요.';
    }
    return { cls: 'warn', pill: 'ok', tag: '✓ 정비구역: 지정 있음', title: '정비 관련 지정 확인: ' + luNames(inside),
      text: text, guess: guess };
  }
  var near = redev.length ? ' 다만 이 필지는 ' + redev[0].name + '에 접해 있습니다.' : '';
  if (strong.length) {
    var allDone = strong.every(function(x) { return x.phase === 'done'; });
    return { cls: allDone ? 'info' : 'warn', pill: 'ok', tag: '정비구역: 지정 없음 · 사업 후보 있음',
      title: '정비구역 지정은 없으나 일치하는 ' + (allDone ? '완료 단계 ' : '') + '사업 후보가 있습니다',
      text: (allDone ? '이미 끝난 사업일 수 있습니다. 아래 사업을 확인하세요.' : '가로주택정비 같은 소규모 사업은 정비구역 지정 없이 진행될 수 있습니다. 아래 사업을 확인하세요.') + near };
  }
  if (bizFail) {
    return { cls: 'warn', pill: 'none', tag: '정비구역: 지정 없음 · 사업 조회 실패', title: '정비구역 지정은 없으나 부산시 사업 목록을 조회하지 못했습니다',
      text: '소규모 정비사업 여부는 확인되지 않았습니다.' + near };
  }
  return { cls: 'info', pill: 'none', tag: '정비구역: 지정 없음', title: '조회된 정비구역 지정이 없습니다',
    text: (bz.status === 'na' ? '사업 단계 조회는 부산만 지원합니다. ' : '') + '사업이 없다고 확정하는 결과는 아닙니다.' + near };
}

function luBizTable(items, stepNote) {
  var WHY = { lot: '지번 일치', name: '건물명 일치', dong: '같은 동', area: '구역명에 동 이름' };
  var PH = { done: ' (완료)', cancelled: ' (해제)' };
  return '<table class="lu-table"><thead><tr><th>사업명</th><th>현재 단계</th><th>위치</th><th>찾은 근거</th></tr></thead><tbody>' +
    items.map(function(x) {
      var nm = luEsc(x.name || '이름 없음');
      var note = (stepNote && x.phase !== 'done' && x.phase !== 'cancelled') ? '<br><small>정비구역 지정 이후 단계일 수 있음</small>' : '';
      return '<tr class="lu-' + luEsc(x.phase) + '"><td>' + (x.url ? '<a href="' + luEsc(x.url) + '" target="_blank" rel="noopener noreferrer">' + nm + '</a>' : nm) + '</td><td>' +
        luEsc(x.step || '미표기') + (PH[x.phase] || '') + note + '</td><td>' + luEsc(x.location || '미표기') + '</td><td>' + (WHY[x.match] || '') + '</td></tr>';
    }).join('') + '</tbody></table>';
}

function luRender(r) {
  var v = luVerdict(r), lu = r.landUse || {}, bz = r.biz || {}, all = lu.all || [], items = bz.items || [], h = [];
  setPill('stLanduse', v.pill, v.tag);
  S.luTitle = v.title; // Step 5 재건축 질문의 참고 표시
  h.push('<b>' + luEsc(v.title) + '</b><br>' + luEsc(v.text));

  var related = all.filter(function(x) { return x.kind === 'related'; });
  if (related.length) h.push('<div>함께 확인할 지정: ' + luEsc(luNames(related)) + '</div>');

  var isStrong = function(x) { return x.match === 'lot' || x.match === 'name'; };
  var guess = v.guess || [];
  var strong = items.filter(isStrong), weak = items.filter(function(x) { return !isStrong(x) && guess.indexOf(x) < 0; });
  if (strong.length) h.push('<div class="lu-cap">유력 후보 (구역 포함 여부는 확인 필요)</div>' + luBizTable(strong));
  if (guess.length) h.push('<div class="lu-cap">' + (guess.length === 1 ? '추정 사업 (같은 동 진행 사업 1건, 지번 매칭 불가)' : '같은 동 진행 사업 후보 ' + guess.length + '건 (특정 불가)') + '</div>' + luBizTable(guess, true));
  if (weak.length) h.push('<details><summary>같은 동의 정비사업 ' + weak.length + '건 (이 주택과 무관할 수 있음)</summary>' + luBizTable(weak) + '</details>');
  if (all.length) h.push('<details><summary>토지이용계획 전체 ' + all.length + '건</summary><div>' + luEsc(luNames(all)) + '</div></details>');

  var why = [];
  if (lu.status === 'fail') why.push('토지이용계획: ' + lu.reason);
  if (bz.status === 'fail') why.push('부산 정비사업: ' + bz.reason);
  if (why.length) h.push('<div class="lu-foot">조회 실패 사유 — ' + luEsc(why.join(' / ')) + ' <button type="button" class="lu-retry" id="luRetry">다시 조회</button></div>');

  h.push('<div class="lu-foot">' + (lu.updated ? '토지이용계획 기준일 ' + luEsc(lu.updated) + ' · ' : '') +
    '<a href="https://www.eum.go.kr/web/ar/lu/luLandDet.jsp?isNoScr=script&amp;mode=search&amp;pnu=' + encodeURIComponent(r.pnu || '') + '" target="_blank" rel="noopener noreferrer">토지이음에서 확인</a>' +
    ' · 참고용이며 최종 확인은 토지이용계획확인서와 관할 구청 기준입니다.</div>');
  banner('landuseMsg', v.cls + ' lu-card', h.join(''));
  if ($('luRetry')) $('luRetry').onclick = function() { startLanduse(S.landuseAddr, true); };
}

/* 같은 필지는 다시 조회하지 않는다(실패했으면 다시 조회). 늦게 온 이전 주소의 응답은 버린다. */
function startLanduse(a, force) {
  if (!a) return;
  var key = [a.admCd, a.platGbCd, a.bun, a.ji].join('-');
  if (!force && S.landuseKey === key) return;
  S.landuseKey = key; S.landuseAddr = a;
  var seq = ++S.landuseSeq;
  S.luTitle = '';
  $('landuseMsg').innerHTML = '';
  setPill('stLanduse', 'loading', '⏳ 정비구역 조회 중...');
  return api('/api/landuse?' + qs({ admCd: a.admCd, platGbCd: a.platGbCd, bun: a.bun, ji: a.ji, jibunAddr: a.jibunAddr, bdNm: a.bdNm }))
    .catch(function(e) {
      var msg = /unknown api/.test(e.message) ? 'Worker v6.19 배포가 필요합니다' : e.message;
      return { pnu: a.admCd + (a.platGbCd === '1' ? '2' : '1') + a.bun + a.ji, landUse: { status: 'fail', reason: msg }, biz: { items: [] } };
    })
    .then(function(r) {
      if (seq !== S.landuseSeq) return;
      if (r.landUse.status === 'fail' || r.biz.status === 'fail') S.landuseKey = '';
      luRender(r);
    });
}
