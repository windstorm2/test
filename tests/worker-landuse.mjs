// /api/landuse 시험(가짜 응답). 실패하면 오류로 끝난다. 실행: node worker-landuse.mjs
import assert from 'node:assert/strict';
const load = n => import('../worker/worker.js?t=' + n).then(m => m.default); // 부산 목록 기억(memo)을 시험마다 비운다
const U = (name, code, at) => ({ prposAreaDstrcCodeNm: name, prposAreaDstrcCode: code, cnflcAt: at, lastUpdtDt: '2026-12-06' });
const B = (areaName, location, step, n, extra) => ({ areaName, location, step, aCode: 'BARA_' + String(n).padStart(13, '0'), telNo: '051-000-0000', phone: '010-0000-0000', ...extra });
const LAND = [U('제3종일반주거지역', 'UQA123', '1'), U('정비구역', 'UDT100', '1'), U('소공원', 'UQT260', '2'), U('소공원', 'UQT260', '2')];
const PLAIN = [U('제2종일반주거지역', 'UQA122', '1')];
const BIZ = [
  B('남천2-3(삼익비치) 재건축', '부산광역시 수영구 남천동 148-4번지 일원', '사업시행계획인가', 84),
  B('남천1 재건축', '수영구 남천동 501, 502-3번지', '이전고시', 1),
  B('남천9 재개발', null, '추진위원회 구성', 2),
  B('명장1 재개발', '동래구 명장1동 300-1번지 일원', '이전고시', 3),
  B('양정1 재개발', '부산진구 양정동 73-7번지 일원', '착공', 4),
  B('우동3 재개발', '해운대구 우동 229번지일원', '관리처분계획인가', 5),
  B('송정A 가로주택정비', '강서구 송정동 10번지', '조합설립인가', 6),
  B('명보아파트 가로주택정비', '-', '사업시행계획인가', 7),
  B('동대신2 재개발', '서구 동대신동2가 87-3번지', '정비구역 해제', 8),
];
async function run(n, q, o = {}) {
  const w = await load(n), calls = [];
  globalThis.fetch = async (u, opt) => {
    calls.push(String(u));
    if (String(u).includes('relay.test')) {
      if (o.landRaw) return new Response(o.landRaw[1], { status: o.landRaw[0] });
      const f = o.land || LAND;
      return Response.json({ landUses: { field: f, totalCount: String(o.total ?? f.length), resultCode: '', resultMsg: '' } });
    }
    if (o.bizRaw) return new Response(o.bizRaw[1], { status: o.bizRaw[0] });
    const p = new URL(u).searchParams, all = o.biz || BIZ, i = (p.get('pageNo') - 1) * p.get('numOfRows');
    return Response.json({ response: { header: { resultCode: '00' }, body: { totalCount: String(all.length), items: { item: all.slice(i, i + Number(p.get('numOfRows'))) } } } });
  };
  const env = { DATA_GO_KR_KEY: 'SECRETKEY', VWORLD_RELAY_URL: 'https://relay.test/api/vworld', VWORLD_RELAY_SECRET: 's' };
  const r = await w.fetch(new Request('https://x.workers.dev/api/landuse?' + new URLSearchParams(q)), env);
  const text = await r.text();
  assert(!text.includes('SECRETKEY') && !text.includes('051-000') && !text.includes('010-0000'), '키·전화번호가 응답에 나오면 안 된다');
  return { j: JSON.parse(text), calls, status: r.status };
}
const addr = (admCd, jibunAddr, bun, ji = '0', bdNm = '') => ({ admCd, jibunAddr, bdNm, platGbCd: '0', bun: bun.padStart(4, '0'), ji: ji.padStart(4, '0') });
const NC = (b, j, nm) => addr('2650010500', `부산광역시 수영구 남천동 ${b}${j ? '-' + j : ''}`, b, j || '0', nm);
const got = r => r.j.biz.items.map(x => x.match + ':' + x.name);
let n = 0; const ok = m => console.log('통과', ++n, m);

let r = await run('a', NC('148', '4', '삼익비치타운'));
assert.equal(r.j.pnu, '2650010500101480004');
assert.deepEqual(r.j.landUse.all.map(x => [x.name, x.rel, x.kind]), [['제3종일반주거지역', '포함', 'other'], ['정비구역', '포함', 'redev'], ['소공원', '저촉', 'other']]);
assert.deepEqual(got(r), ['lot:남천2-3(삼익비치) 재건축', 'dong:남천1 재건축', 'area:남천9 재개발']);
assert.equal(r.j.biz.items[0].url, 'https://dynamice.busan.go.kr/home/BARA_0000000000084/main.do');
assert.equal(r.j.biz.items[1].phase, 'done');
assert(r.calls.filter(u => u.includes('6260000')).every(u => !decodeURIComponent(u).includes('남천')), '주소를 부산시 API로 보내면 안 된다');
ok('정비구역 지정 + 지번 일치, 위치 없는 사업은 구역명으로, 주소·키·전화번호 미노출');
r = await run('b', NC('148', '9', '삼익비치타운')); assert.equal(got(r)[0], 'name:남천2-3(삼익비치) 재건축'); ok('지번이 달라도 건물명으로 찾음');
r = await run('c', NC('502', '3')); assert.equal(got(r)[0], 'lot:남천1 재건축'); ok('쉼표로 나열된 지번');
r = await run('d', addr('2623010200', '부산광역시 부산진구 양정동 73-7', '73', '7')); assert.deepEqual(got(r), ['lot:양정1 재개발']); ok('부산진구');
r = await run('e', addr('2626010300', '부산광역시 동래구 명장동 300-1', '300', '1')); assert.deepEqual(got(r), ['lot:명장1 재개발']); ok('명장1동 = 명장동');
r = await run('f', addr('2635010500', '부산광역시 해운대구 우동 229', '229')); assert.deepEqual(got(r), ['lot:우동3 재개발']); ok('한 글자 동, "번지일원"');
r = await run('g', addr('2635010700', '부산광역시 해운대구 송정동 10', '10')); assert.deepEqual(got(r), []); ok('구가 다른 같은 이름의 동은 제외');
r = await run('h', addr('2614010300', '부산광역시 서구 동대신동2가 87-3', '87', '3')); assert.deepEqual(got(r), ['lot:동대신2 재개발']); assert.equal(r.j.biz.items[0].phase, 'cancelled'); ok('동대신동2가, 해제 구분');
r = await run('i', addr('2614010400', '부산광역시 서구 동대신동3가 87-3', '87', '3')); assert.deepEqual(got(r), []); ok('2가와 3가는 다른 동');
r = await run('j', addr('2638010100', '부산광역시 사하구 괴정동 5-1 명보아파트', '5', '1', '명보아파트')); assert.deepEqual(got(r), []); ok('위치가 없고 이름이 두 글자뿐이면 다른 동 건물과 잇지 않음');
r = await run('k', addr('4833011000', '경상남도 양산시 물금읍 범어리 100', '100')); assert.equal(r.j.biz.status, 'na'); assert.equal(r.calls.length, 1); assert.equal(r.j.landUse.status, 'ok'); ok('부산 밖은 지정 여부만');
r = await run('l', NC('148', '4'), { landRaw: [200, '{"landUses":{"resultCode":"INVALID_TYPE","resultMsg":"pnu"}}'] }); assert.equal(r.j.landUse.status, 'fail'); assert.equal(r.j.biz.items.length, 3); ok('브이월드 오류 코드 = 조회 실패, 부산 결과는 유지');
r = await run('m', NC('148', '4'), { land: [] }); assert.equal(r.j.landUse.status, 'fail'); ok('0건은 지정 없음이 아니라 조회 실패');
r = await run('n', NC('148', '4'), { landRaw: [400, '{"error":"허용되지 않은 서비스입니다."}'] }); assert.match(r.j.landUse.reason, /중계 서버 재배포/); ok('중계 서버 미배포 안내');
r = await run('o', NC('148', '4'), { bizRaw: [200, '<x><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></x>'] }); assert.equal(r.j.landUse.status, 'ok'); assert.match(r.j.biz.reason, /NOT_REGISTERED/); ok('부산시 키 오류, 지정 결과는 유지');
r = await run('p', NC('148', '4'), { land: [U('농어촌정비구역', 'X', '1'), U('지구단위계획구역', 'UQQ300', '1'), U('정비구역', 'UDT100', '3')] }); assert.deepEqual(r.j.landUse.all.map(x => x.kind), ['other', 'related', 'redev']); ok('지정 분류');
const many = [...Array.from({ length: 356 }, (_, i) => B('기타' + i, '금정구 장전동 ' + (i + 1), '착공', 1000 + i)), BIZ[0]];
r = await run('q', NC('148', '4'), { biz: many }); assert.equal(r.j.biz.listed, 357); assert.equal(got(r).length, 1); assert.equal(r.calls.length, 5); ok('357건을 4쪽으로 모두 읽음');
r = await run('r', { admCd: '26500', bun: '1' }); assert.equal(r.status, 500); ok('필지번호를 만들 수 없으면 오류');
console.log('모두 통과');
