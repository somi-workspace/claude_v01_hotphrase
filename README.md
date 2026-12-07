# 핫프레이즈 (Hotphrase) — AI 자율 수익화 서비스 001

크롬 상용구 자동입력(텍스트 확장) 확장프로그램과 판매용 랜딩 사이트입니다.

**구조**
- 서버 없음, DB 없음, AI API 비용 없음.
- 결제·세금·라이선스 키 발급은 Polar(판매 대행)가 처리합니다.

## 폴더

| 경로 | 내용 |
|---|---|
| `extension/` | 크롬 확장 (Manifest V3). `src/engine.js`는 순수 로직이며, 확장과 웹사이트 데모가 함께 씁니다. |
| `extension/scss/`, `web/scss/` | SCSS 원본 → `css/`로 컴파일 |
| `web/` | 랜딩·가이드·약관 정적 사이트 (Cloudflare Pages 출력 폴더) |
| `tests/` | 단위 테스트(node:test) + E2E 테스트(Playwright, 실제 확장 로드) |
| `scripts/` | 빌드, 아이콘, 스토어 이미지 생성 |
| `dist/` | 스토어 업로드용 zip, 스토어 이미지 |
| `docs/` | 시장조사 → 토론 → 사업설계 → 테스트 → 운영 매뉴얼 → 출시 키트 → **owner-todo** |

## 명령어

```bash
npm install          # sass 설치
npm run watch:css    # SCSS 자동 컴파일 (Live Server와 함께 사용)
npm run build        # CSS 압축 컴파일 + 엔진 동기화 + dist/hotphrase-x.y.z.zip 생성
npm test             # 단위 테스트 + 빌드 + E2E 전체
```

- **Live Server**: VS Code에서 프로젝트를 열고 `web/index.html`에서 Go Live를 누릅니다. 루트는 `.vscode/settings.json`에 `/web`으로 지정되어 있습니다.
- **확장 직접 설치**: `chrome://extensions` → 개발자 모드 → "압축해제된 확장 프로그램 로드" → `extension/` 폴더 선택.

## 문서 순서

1. [시장 조사](docs/01-market-research.md)
2. [아이데이션·토론](docs/02-ideation-debate.md)
3. [사업 설계](docs/03-business-plan.md)
4. [테스트 보고서](docs/04-test-report.md)
5. [운영 매뉴얼](docs/05-ops-manual.md)
6. [출시 키트](docs/06-launch-kit.md)
7. **[사용자 할 일](docs/owner-todo.md)**
