# 6단계. 출시 준비 키트

## A. 크롬 웹 스토어 등록 정보 (복사해서 붙여넣기)

**카테고리**: 생산성 (Productivity) / Workflow & Planning
**언어**: 한국어(기본), English 추가

### 한국어 상세 설명
```
같은 답장, 단축어 하나로 끝내세요.

/배송 이라고 치면 "주문하신 상품은 12월 9일 (수)에 발송될 예정입니다…"가 바로 입력됩니다.
스마트스토어·쿠팡 문의 답변, 이메일, 채팅 상담, 채용 안내 메일 등 반복 타이핑을 없애 드립니다.

■ 주요 기능
• 단축어 즉시 변환 – 입력칸, 메일, 채팅, 웹 에디터 등 대부분의 사이트에서 동작
• 한글 완벽 지원 – 한글 조합이 끝난 뒤 변환, /인사 같은 한글 단축어 사용 가능
• 날짜 자동 계산 – {date+2:M월 D일 (ddd)} → 12월 9일 (수)
• 커서 위치 지정 – {cursor}
• 팝업에서 검색 후 클릭 복사
• [Pro] 빈칸 채우기 양식 – {input:고객명} 입력창이 떠서 이름·주문번호만 채우면 완성
• [Pro] 상용구 무제한, 백업·복원(팀 공유), 사이트별 끄기

■ 개인정보 보호
• 회원가입 없음
• 상용구는 내 브라우저에만 저장, 외부 전송 없음
• 웹페이지 내용을 수집하지 않습니다

■ 가격
• 무료: 상용구 15개
• Pro 평생 이용권: $15 1회 결제 (구독 없음, 14일 환불 보장)

사용 팁: 단축어를 / 나 ; 로 시작하면 일반 문장과 겹치지 않습니다.
```

### English description
```
Stop retyping the same replies. Type ;ship and get "Your order will ship on Wed, 12/09…" with the date already calculated.

FEATURES
• Instant expansion in inputs, textareas and rich editors (Gmail, help desks, chat tools)
• Smart dates: {date+2:ddd, MM/DD}
• Cursor placement: {cursor}
• IME-safe: waits for Korean/Japanese/Chinese composition to finish
• Search & click-to-copy popup
• Pro: fill-in forms {input:Name}, unlimited snippets, backup/restore, per-site off switch

PRIVATE BY DESIGN
• No account, no cloud, no tracking
• Snippets stay in your browser; page content is never collected

PRICING
• Free: 15 snippets
• Pro lifetime: $15 one-time — no subscription, 14-day refund
```

### 단일 목적 설명 (Single purpose)
```
Expands user-defined shortcuts into saved text snippets while the user types in text fields.
```

### 권한 사유 (Permission justification)
| 권한 | 사유 (영문 제출용) |
|---|---|
| `storage` | Stores the user's snippets, settings and license status locally in chrome.storage.local. |
| Content script on all URLs | Text expansion must work in any text field the user types into, on any website. The script only reads the characters immediately before the caret to detect a shortcut and never transmits page content. |
| Host `https://api.polar.sh/*` | Validates the user's Pro license key with our payment provider (Polar). Only the license key is sent. |
| Remote code | No. All code is packaged in the extension. |

### 데이터 사용 공개 (Privacy practices 탭)
- 수집 항목: **없음**. 라이선스 키는 인증 목적으로만 Polar에 전송합니다. 스토어 양식에서 "Authentication information" 항목에 체크하고 이 사유를 적습니다.
- 체크해야 할 확인 항목 3개
  - 판매하지 않음
  - 핵심 기능과 무관한 용도로 사용·전송하지 않음
  - 신용 평가 목적으로 사용하지 않음
- 개인정보처리방침 URL: `https://hotphrase.app/privacy.html`

### 이미지 (생성 완료 `dist/store/`)
| 파일 | 용도 |
|---|---|
| `screenshot-welcome-ko.png`, `screenshot-options-ko.png` | 한국어 스크린샷 (1280×800) |
| `screenshot-welcome-en.png`, `screenshot-options-en.png` | 영문 스크린샷 |
| `promo-small-440x280.png` | 작은 프로모션 타일 |
| `extension/icons/icon128.png` | 아이콘 |

## B. 검색엔진 최적화 (완료된 항목)
- 모든 페이지에 title, description, canonical, hreflang(ko/en), OG 태그가 들어 있습니다.
- `sitemap.xml`, `robots.txt`
- JSON-LD 구조화 데이터: SoftwareApplication(가격 포함), Article
- 검색 의도 콘텐츠: `guide/smartstore-cs-reply.html` (CS 상용구 20선)
- 배포 후 사용자 작업: Google Search Console과 네이버 서치어드바이저에 사이트 등록 + 사이트맵 제출 (owner-todo 8번)

## C. 초기 고객 유입 계획 (출시 후 4주)

| 주차 | 채널 | 내용 |
|---|---|---|
| 1 | 디스콰이엇, 지인 셀러 5명 | 제작기 + 무료 설치 요청, 피드백 수집 |
| 1 | 네이버 블로그 (본인 계정) | 가이드 글 요약본 + 사이트 링크 |
| 2 | 셀러 커뮤니티 (셀러오션, 네이버 카페) | **홍보 규정을 반드시 확인 후** "CS 상용구 20선" 정보글 공유 |
| 3 | Product Hunt | 영문 런칭 (화~목 오전 0:01 PST) |
| 3 | Reddit r/chrome_extensions | 셀프 홍보 허용 형식으로 게시 |
| 4 | 스토어 리뷰 요청 | 만족한 초기 사용자에게 리뷰 요청 (리뷰 수가 스토어 순위에 영향) |

### 커뮤니티 게시글 초안 (국내)
```
제목: 스마트스토어 문의 답변, 단축어로 자동 입력하는 법 (상용구 20개 공유)

매일 같은 배송·교환 문의에 답하다가, 단축어만 치면 답변이 자동으로 들어가는 크롬 확장을 직접 만들었습니다.
/배송 → "주문하신 상품은 12월 9일 (수)에 발송될 예정입니다" 처럼 날짜도 자동 계산돼요.

- 가입 없음, 상용구는 내 PC에만 저장
- 무료로 15개까지
- 자주 쓰는 CS 상용구 20개를 정리해 뒀으니 복사해서 쓰셔도 됩니다: https://hotphrase.app/guide/smartstore-cs-reply.html

써보시고 불편한 점 알려주시면 바로 고치겠습니다!
```

### Product Hunt 한 줄 소개
`Hotphrase — A private text expander for Chrome. No account, lifetime Pro, no subscription.`
