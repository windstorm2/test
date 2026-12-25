# 주택연금 상담 및 신청 도구 (개발용 저장소)

고령의 주택연금 상담 고객에게 빠르고 정확하게 안내하기 위한 상담 직원용 보조도구입니다.
입력정보 → 설명자료 생성 → 계약서류 자동 완성 및 출력을 목표로 합니다.

- 이 저장소(`test`)는 **개발용**입니다. 모든 수정은 여기서만 합니다.
- 운영용은 `home_pension` 저장소이며, 검증이 끝난 결과만 옮깁니다.

## 현재 상태 (2026-12-25)

- 담보방식 추천 v1.5 교체는 브랜치 `feature/collateral-v1.5`에 있고 main 반영 전입니다.
- 화면은 main이 최신이며(GitHub Pages 자동 반영), Worker는 `worker/worker.js` v6.19입니다. 로그인(공용 계정, 1시간 만료)이 켜져 있습니다.
- 처음 이어받는다면 [docs/HANDOFF.md](docs/HANDOFF.md)를 가장 먼저 읽습니다.
- 개발용 화면: https://windstorm2.github.io/test/
- 통합 전 기존 도구와 명세는 [docs/reference/](docs/reference/)에 있습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [docs/HANDOFF.md](docs/HANDOFF.md) | 인수인계 기록 (가장 먼저 읽음) |
| [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | 프로젝트 개요, 원칙, 단계별 현황, 작업 순서 |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | 요건정의(적용 로직 전체) |
| [docs/DIRECTORY.md](docs/DIRECTORY.md) | 폴더 구조, 파일별 역할, 코드를 고칠 때의 규칙 |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | 변경 이력 |
| [docs/reference/](docs/reference/) | 통합 전 기존 도구·명세 |
| [tests/README.md](tests/README.md) | 간단한 시험 모음 |

## 다른 환경(AI 서비스 포함)에서 이어서 작업할 때

1. 위 문서를 표의 순서대로 읽습니다.
2. 코드나 로직을 고치면 같은 커밋에서 `docs/CHANGELOG.md`와 관련 문서를 함께 고칩니다.
3. 큰 변경 전에는 git 태그를 만들어 둡니다(예: `git tag before-xxx`). 2026-12-02에 이전 커밋 기록을 통합했으므로 그 이전 상태는 복구할 수 없습니다.
4. 인증키와 고객 정보는 코드에 넣지 않습니다. 이 저장소는 공개 상태입니다.
5. `js/` 파일은 `index.html`에 적힌 순서대로 불러와야 합니다. 규칙은 `docs/DIRECTORY.md`에 있습니다.
