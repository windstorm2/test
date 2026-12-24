# backup/collateral-v6.1

담보방식 추천 교체(요건정의서 v1.5) **이전**의 v6.1 상태 복사본입니다. 기준 커밋 `4f2ab35`.
이 폴더의 파일은 화면에서 읽지 않습니다(보관용).

## 되돌리는 방법
1. 가장 쉬운 방법: 태그 `before-collateral-v1.5`로 되돌립니다.
   - `git checkout before-collateral-v1.5 -- js/collateral.js index.html css/main.css tests/smoke.js docs/REQUIREMENTS.md`
   - 새로 추가된 파일(`js/collateral-text.js`, `tests/collateral-v15.js` 등)은 지우고, `index.html`의 해당 script 줄이 없는지 확인합니다.
2. 태그를 쓸 수 없으면 이 폴더의 파일을 원래 위치로 복사합니다.
   - `collateral.js`→`js/`, `index.html`→루트, `main.css`→`css/`, `smoke.js`→`tests/`, `REQUIREMENTS.md`→`docs/`

## 보관 파일
| 파일 | 원래 위치 |
|---|---|
| collateral.js | js/collateral.js |
| index.html | index.html |
| main.css | css/main.css |
| smoke.js | tests/smoke.js |
| REQUIREMENTS.md | docs/REQUIREMENTS.md |

주의: 이 백업 이후 다른 작업(예: 정비구역 조회)이 main에 먼저 반영되면, 파일 전체를 되돌릴 때 그 작업도 사라집니다. 그때는 태그 기준 비교(diff) 후 담보방식 관련 부분만 되돌립니다.
