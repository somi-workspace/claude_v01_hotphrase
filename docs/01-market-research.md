# 1단계. 시장 조사 결과

- 조사일: 2026-12-07
- 수행: 서브에이전트 A(시장·사업성), B(기술·운영), C(비판 검토)가 각자 독립적으로 웹 검색을 수행했습니다.
- **조사의 한계 (중요)**
  - 이 실행 환경의 네트워크 정책 때문에 trustmrr.com, indiehackers.com, revenuecat.com, polar.sh 페이지를 직접 열 수 없었습니다.
  - 모든 수치는 **검색 결과 요약(snippet)에서 확인한 값**입니다. 원문 페이지를 정밀 검증하지 못했습니다.
- 신뢰도 표기
  - **[V]** TrustMRR가 결제사(Stripe·Polar·RevenueCat) 연동으로 매출을 검증한 값
  - **[S]** 창업자 자가 보고
  - **[E]** 제3자 추정

## 1. 기준 통계 (현실 점검)

| 사실 | 출처 |
|---|---|
| 구독 앱의 1년차 평균 월 매출은 약 $72. 2년 안에 월 $1k에 도달하는 앱은 17%. | RevenueCat *State of Subscription Apps 2025/2026* |
| Indie Hackers에서 Stripe 매출이 검증된 제품 중 약 49~54%가 매출 $0 | IH 게시글 및 4,500개 제품 스크랩 분석 (dev.to) |
| 월 $1k MRR에 도달한 제품도 도달까지 중간값 8~9개월 | IH 분석 게시글 |
| TrustMRR 등록 제품 중 월 $1,000 이상 검증 매출은 약 9.5% | crawlora 데이터셋 [E] |
| AI Overviews 이후 검색 1위 클릭률이 약 38~58% 감소 | Ahrefs, Search Engine Journal |

**결론**
- 목표인 월 순수익 20만~100만 원은 이미 **중간값보다 높은 성과**입니다.
- 실패 원인 1위는 기술이 아니라 **유통(고객 확보)** 입니다.

## 2. 실제 매출 사례 (40개 중 핵심)

목표 범위(월 10만~500만 원)에 해당하는 사례 위주로 정리했습니다. 전체 목록은 이 문서 하단의 "부록: 전체 표"에 있습니다.

| 제품 | 내용 | 매출 | 유입 경로 | 신뢰도 |
|---|---|---|---|---|
| Subtitle Downloader | 자막 다운로드 크롬 확장 | MRR $667, 구독 157명 | Chrome Web Store | [V] |
| Easy Folders | ChatGPT 대화 폴더 확장 | MRR $3.7k (출시 6개월) | Chrome Web Store | [S] |
| LinkedIn 글 재작성 확장 | 크롬 확장 | MRR $1.2k | Chrome Web Store | [S] |
| Amazon 리뷰 추출 확장 | 크롬 확장 | MRR $98 | Chrome Web Store | [V] |
| BudgetSheet | 구글 시트 애드온 | MRR $1.6k, 전환율 4% | Workspace Marketplace | [S] |
| Sync2Sheets | 노션→시트 동기화 | 월 약 $9k, 설치 16만 | Workspace Marketplace | [S] |
| Storelister | B2B 상품 조사 DB | MRR $1,589, 구독 51명 | SEO | [V] |
| VibeBot / ShotCaller / SalesGenie | 디스코드 봇 | MRR $0.8k~2.6k | Discord | [V] |
| Practiceme | AI 영어 튜터 | MRR $2,649 | – | [V] |
| Study Guard | 학습 앱 | MRR $2,678 | App Store | [V] |
| WP RSVP / SSL Zen | 워드프레스 플러그인 | 월 $700 / $5k | WordPress.org | [S] |
| Mkdirs | 디렉터리 보일러플레이트 | 30일 $967 | PH, X, SEO | [V] |
| 노션 템플릿 1인 사이트 (한국) | 템플릿 판매 | 월 약 100만 원 (1년 이상 운영 후) | 구글 검색 | [S] |
| KoriQuest / Hangulio (한국 개발자) | 한국어 학습 앱 | MRR $141 / $38 | App Store | [V] |

**부정적 신호: 범용 도구는 검증 매출이 매우 작습니다 [V]**

| 제품 | 30일 매출 |
|---|---|
| Invomaker (견적서) | $15 |
| BuildReceipts | $25 |
| Invoala | $33 |
| toPDF | $20 |
| Convert Bank Statement | $31 |

## 3. 실패·종료 사례 (11건)

| 사례 | 원인 |
|---|---|
| 프로젝트관리 SaaS: MRR $837 → $0 (3개월) | 초기 고객이 지인이었음. 월 이탈률 43% |
| 어느 SaaS: MRR $2.8k → $340 | 업데이트 중단, 창업자가 여러 프로젝트로 분산 |
| MRR $30k SaaS | 제3자 플랫폼에서 이메일 한 통을 받고 매출 $0 |
| Kozmos (크롬 확장) | 스토어에서 반복 삭제, 통보 없이 제거 |
| Graffino 확장 (사용자 2.4만) | 상표권 문제로 삭제, 이의제기 불가 |
| Voiczy | Supabase 무료 플랜이 비활성 상태로 일시중지되어 백엔드 다운 |
| Collecta | 포지셔닝 실패. 누적 매출 $274 |
| 사용자 2만 명, 매출 $0 | 지불 의사 검증 안 함 |
| RecoverFlow | 출시 5일간 가입 0명. 고객 인터뷰 없이 개발 |
| Hakeema | 외주 개발처럼 변질되어 종료 |
| 블덱스 (한국, 네이버 블로그 지수) | 플랫폼(네이버) 정책 변경 |

## 4. 도출한 패턴

1. **플랫폼 안의 마켓플레이스 검색에서 유입을 얻는 제품**이 광고 없는 1인 개발자에게 가장 유리합니다. Chrome Web Store, Workspace, Shopify, WordPress가 해당합니다.
2. **범용 웹 유틸리티는 이미 상품화(commodity)되었습니다.** 견적서·PDF 변환기 등은 월 $1~110 수준이고, 프로그래매틱 SEO 트래픽의 방문자당 수익은 약 $0.001입니다.
3. **이미 사람들이 쓰는 도구 안에 붙는 좁은 워크플로 애드온**이 월 $100~3.5k MRR에 도달합니다.
4. **낮은 유지보수의 조건**
   - 다른 사이트 HTML 스크래핑에 의존하지 않을 것
   - 사용량에 비례하는 LLM 비용이 없을 것
   - 무료 플랜 서버가 자동으로 일시중지되지 않을 것
5. **결제 (한국 거주 개인 기준)**
   - Stripe는 한국 판매자를 직접 지원하지 않습니다.
   - Lemon Squeezy는 2026-11-16 종료를 발표했습니다 (2027-03-31 결제 중단).
   - Polar.sh는 판매 대행사(MoR)이며, 문서상 한국 개인 계좌 정산을 지원합니다.

## 5. 출처 (주요)

- https://www.revenuecat.com/state-of-subscription-apps-2026/
- https://www.revenuecat.com/state-of-subscription-apps-2025
- https://trustmrr.com/startup/subtitle-downloader
- https://trustmrr.com/country/KR
- https://www.indiehackers.com/post/i-analyzed-30-failed-micro-saas-products-these-patterns-kept-repeating-a0aecfd9c4
- https://dev.to/agenthustler/i-scraped-4500-indiehackers-products-heres-what-the-mrr-data-reveals-18ki
- https://dev.to/ktg0215/real-numbers-freemium-chrome-extension-monetization-after-6-months-5hga
- https://dev.to/vlucas/how-i-built-a-google-sheets-extension-making-16k-mrr-1amn
- https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/
- https://polar.sh/docs/merchant-of-record/supported-countries
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down
- https://docs.stripe.com/payments/kr-market
- https://vercel.com/docs/plans/hobby (Hobby 플랜 상업적 이용 금지)
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://tools.devcomma.com/tools/pdf-redaction (경쟁 무료 도구 확인용)

## 부록: 전체 표

| # | 제품 | 매출 | 신뢰도 |
|---|---|---|---|
| 1 | Subtitle Downloader | MRR $667 | V |
| 2 | Amazon Reviews Extractor | MRR $98 | V |
| 3 | PlugMonkey | 30일 $463 | V |
| 4 | TradingView Shortcuts | 30일 $19 | V |
| 5 | Easy Folders | MRR $3.7k | S |
| 6 | LinkedIn rewriter | MRR $1.2k | S |
| 7 | Anki add-on | 월 $500 | S |
| 8 | BudgetSheet | MRR $1.6k | S |
| 9 | Sync2Sheets | 월 $9k | S |
| 10 | Sheetrev | 가격 €19~49 (매출 미상) | – |
| 11 | Storelister | MRR $1,589 | V |
| 12 | FoundGPT (Shopify) | MRR $193 | V |
| 13 | Cowlendar (Shopify) | 30일 약 $108k | V |
| 14 | WideBundle (Shopify) | MRR $25k | S |
| 15 | Shopify 앱 (Erikas M.) | MRR $6.5k | S |
| 16 | WP RSVP | 월 $700 | S |
| 17 | Vimeography | 월 $11k | S |
| 18 | SSL Zen | 월 $5k | S |
| 19 | WordPress 사이드 프로젝트 | 월 $500 | S |
| 20 | SEO Stuff | 월 $780 | S |
| 21 | pSEO SaaS | MRR $1k | S |
| 22 | Mkdirs | 30일 $967 | V |
| 23 | ListMySaaS | 30일 $48 | V |
| 24 | INXANITY Labs | 30일 $765 (방문 66.6만) | V |
| 25 | VibeBot.gg | MRR $2,029 | V |
| 26 | ShotCaller | MRR $811 | V |
| 27 | SalesGenie | MRR $2.6k | V |
| 28 | Adverse Monitor | MRR $356~389 | V |
| 29 | Manner | MRR $507 | V |
| 30 | AIRIX | 30일 $947 | V |
| 31 | Practiceme | MRR $2,649 | V |
| 32 | Study Guard | MRR $2,678 | V |
| 33 | RePho | 30일 $181 | V |
| 34 | Lucyd | 30일 $492 | V |
| 35 | Magnetic | 30일 $116 | V |
| 36 | Mirra | MRR $1,881 | V |
| 37 | Language Babe Trainer (KR) | 30일 $3.3k | V |
| 38 | KoriQuest (KR) | MRR $141 | V |
| 39 | Hangulio (KR) | MRR $38 | V |
| 40 | Etsy 프린터블 실험 | 4개월 $6,161 | S |
