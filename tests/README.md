# tests

실제 서버나 브라우저 없이 돌리는 간단한 시험 모음입니다(Node 18 이상).

| 파일 | 하는 일 | 실행 |
|---|---|---|
| `smoke.js` | 가상 브라우저(jsdom)로 `index.html`을 열어 스크립트 오류가 없는지 확인 | `cd tests && npm i && node smoke.js` |
| `ui-guarantee.js` | 보증금액 표시, 그래프 입력칸, 설정세금 표시 확인 | `node ui-guarantee.js` |
| `worker-guarantee.mjs` | Worker가 `guarantee`를 돌려주는지, 변수 누락 시 오류 표시, `/api/calc` 삭제 확인(HF 호출은 가짜 응답) | `node worker-guarantee.mjs` |
| `worker-fixedterm.mjs` | 확정기간혼합 산출(연령 제한, 의무설정인출한도 자동 조정, 보증금액) 확인(가짜 응답) | `node worker-fixedterm.mjs` |
| `ui-fixedterm.js` | 지급기간 선택지 연령별 비활성화, 확정혼합 결과 표시·신청서 반영 확인 | `node ui-fixedterm.js` |
| `worker-landuse.mjs` | 정비구역 지정 분류, 부산 사업 매칭, 조회 실패 구분, 키·전화번호 미노출 확인(가짜 응답, 실패하면 오류로 끝남) | `node worker-landuse.mjs` |
| `ui-landuse.js` | 정비구역 카드 문구, 중복 조회 방지, 늦은 응답 처리 확인(실패하면 오류로 끝남) | `node ui-landuse.js` |
| `ui-collateral.js` | 담보방식 화면: 선택 차단(버튼·신청서 목록), 전환 사유, 확인서·계획 확인, 입력 변경 시 초기화, 옛 설정금액·늦은 응답 차단, 인쇄(실패하면 오류로 끝남) | `node ui-collateral.js` |
| `hf-sise.mjs` | HF 시세 응답 해석 확인(가짜 응답) | `node hf-sise.mjs` |
| `collateral-v15.js` | 담보방식 v1.5 판정 엔진: 요건 9.5 T1~T22, 전수 조합, 경계값(실패하면 오류로 끝남, 설치 불필요) | `node collateral-v15.js` |
| `collateral-v15-text.js` | 담보방식 v1.5 문구: 모든 ID에 문구가 있는지, `{앞 / 뒤}`·`[조건]` 처리, 치환 잔재·출처 번호 없음(실패하면 오류로 끝남, 설치 불필요) | `node collateral-v15-text.js` |

- `collateral-v15*.js`를 뺀 나머지는 대부분 통과/실패 표시 대신 결과를 출력하므로 출력 내용을 읽고 판단합니다.
- 실제 HF·공공데이터 서버 호출은 시험하지 않습니다. 그건 배포한 화면에서 사용자가 확인합니다.
