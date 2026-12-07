# 사용자(사업 소유자)가 처리해야 할 최소 작업 목록

본인 인증, 비용 지출, 정산 계좌, 법적 동의, 공개 배포 승인이 필요한 일만 남겼습니다. 순서대로 진행하세요. 예상 총 소요는 약 2~3시간이고, 심사 대기 시간은 별도입니다.

## 필수 (출시 전)

### 1. 이름·도메인 확인 (10분, 약 2~3만 원/년)
- **제출 전에 반드시 직접 확인하세요.** "Hotphrase / 핫프레이즈"의 상표 충돌 여부는 검증하지 않았습니다.
  - 확인 방법: 크롬 웹 스토어 검색, 키프리스(kipris.or.kr) 상표 검색
- 겹치면 새 이름만 알려 주세요. Claude가 전체 이름을 일괄 교체합니다.
- Cloudflare 계정을 만들고 **Domains → Register**에서 `hotphrase.app`을 구매합니다. 자동 갱신을 켜 두세요.
- 다른 도메인을 사면 `hotphrase.app` 문자열을 일괄 교체해야 합니다. Claude에게 요청하세요.

### 2. GitHub 저장소 + Cloudflare Pages 배포 (20분, 0원)
1. GitHub에 비공개 저장소를 만들고 이 프로젝트를 push합니다.
   - 저장소를 Claude Code 세션에 연결하면 Claude가 push할 수 있습니다.
2. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git**에서 저장소를 선택합니다.
   - Build command: *(비움)*
   - Build output directory: `web`
3. Custom domains에 `hotphrase.app`을 추가합니다.
4. `https://hotphrase.app` 접속을 확인합니다.

### 3. Polar 판매자 계정 (30분 + 심사)
1. polar.sh에 가입하고 Organization을 만듭니다.
2. **본인 인증(KYC)과 정산 계좌를 연결합니다.** Stripe Connect Express, 본인 명의 원화 계좌.
3. Products → New
   - 이름: Hotphrase Pro (Lifetime)
   - 가격: $15 one-time
   - Benefits: **License Keys** 추가 (만료 없음, 활성화 제한 없음 또는 3)
4. 상품의 **Checkout Link**를 복사합니다.
5. Settings에서 **Organization ID**를 복사합니다.

### 4. 설정값 입력 → Claude에게 전달 (5분)
아래 세 값을 Claude에게 알려 주시면 코드 반영, 테스트, 재빌드까지 진행합니다.
- Polar Organization ID → `extension/src/license.js`의 `POLAR_ORGANIZATION_ID`
- Polar Checkout Link → `web/js/config.js`의 `checkoutUrl`, `extension/src/license.js`의 `CHECKOUT_URL`
- 고객 문의 이메일 → `web/js/config.js`의 `supportEmail`

**첫 판매 전 확인**: Polar 샌드박스(sandbox.polar.sh)에서 테스트 구매를 한 번 합니다. 받은 키를 확장의 라이선스 탭에 넣었을 때 "Pro가 활성화되었습니다"가 나오는지 확인하세요. 이 환경에서는 Polar 접속이 막혀 실제 API를 시험하지 못했습니다.

### 5. 약관·방침 확정 (10분, 법적 동의)
- `web/privacy.html`, `web/terms.html`의 `[운영자 성명 또는 상호]`, 시행일, 연락처를 채웁니다. 원하시면 Claude에게 값만 주셔도 됩니다.
- 초안 내용을 읽고 동의하는지 확인합니다. 필요하면 전문가 검토를 받으세요.

### 6. 크롬 웹 스토어 등록 (30분, $5 1회 + 심사 1~7일)
1. chrome.google.com/webstore/devconsole에서 개발자 등록($5)하고 본인 인증을 마칩니다.
2. 새 항목 → `dist/hotphrase-1.0.0.zip` 업로드
   - 4번을 반영한 뒤 Claude가 다시 빌드한 zip을 쓰세요.
3. 등록 정보, 권한 사유, 개인정보 공개는 `docs/06-launch-kit.md`의 내용을 그대로 붙여 넣습니다.
4. 스크린샷은 `dist/store/` 폴더의 파일을 씁니다.
5. **공개 배포 승인**: 심사 제출
6. 승인 후 스토어 URL을 Claude에게 전달합니다. Claude가 `web/js/config.js`의 `chromeWebStoreUrl`에 반영합니다.

## 권장 (출시 직후)

### 7. 세무 (1회 상담)
- 판매가 반복되면 **사업자등록(간이과세)**을 홈택스에서 무료로 신청하는 것을 권장합니다. Agent B 조사 기준으로 사업 개시 후 20일 이내입니다.
- Polar(해외 MoR) 정산금의 부가세 영세율 적용 여부가 불확실합니다. 2026년 국세청 해석 사례가 엇갈립니다.
  - 세무사 1회 상담 또는 국세청 126에 문의하세요.
- 통신판매업 신고는 간이과세자이거나 직전 연도 거래가 50건 미만이면 면제라는 자료가 있지만, 출처 간 세부 내용이 엇갈립니다. 관할 구청에 확인하세요.

### 8. 검색 등록 (10분)
- Google Search Console과 네이버 서치어드바이저에 사이트를 등록하고 `https://hotphrase.app/sitemap.xml`을 제출합니다.

### 9. 첫 사용자 확보
- `docs/06-launch-kit.md`의 C 계획에 따라 커뮤니티에 게시합니다. 계정이 필요해 대신할 수 없는 작업입니다.

## 비용 요약

| 항목 | 금액 |
|---|---|
| 크롬 웹 스토어 | $5 (1회) |
| 도메인 | 약 2~3만 원/년 |
| **합계** | **약 4만 원 이내** (예산 30만 원) |
