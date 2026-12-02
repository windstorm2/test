# 참고 자료 (통합 전 기존 도구와 명세)

2026-11-22 시점의 기존 파일입니다. 메인 도구에 아직 통합하지 않았거나, 통합할 때 근거로 삼은 자료입니다. 고치지 않습니다.

| 파일 | 내용 |
|---|---|
| `collateral-tool.html` | 담보제공방식 추천 도구(기존). 메인 도구의 Step 5(`js/collateral.js`)가 이 로직을 옮겨 갔습니다 |
| `collateral-algorithm-spec.md` | 위 도구의 적용 로직·알고리즘 명세 |
| `collateral-comparison.md` | 담보방식 비교, 위험 분석, 추천안(일부 오류는 `docs/HANDOFF.md` 9번 참고) |
| `registry-docs-prototype.html` | 등기서류(위임장·확인서면) 자동 작성 시제품. `forms/` 개발 때 참고 |

나누기 전 통합 도구 v6.0(한 파일)과 Worker v6.2 등 이전 코드는 git 기록에 있습니다(`git log -- backup/`).
