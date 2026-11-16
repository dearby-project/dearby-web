# 연락처 인증 흐름

프로필의 이메일과 전화를 새 값으로 바꿀 때 그 값을 인증하는 화면의 흐름을 적는다. 앱(iOS · Android)이 같은 흐름을 만들 수 있게 쓰고, 웹 구현(#159 · #160)의 파일 위치를 함께 적는다.

- 서버: [이메일 인증 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/email-verification.md) · [휴대폰 인증 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/phone-verification.md)(서버 PR #166). 토큰 확인 · 횟수 제한 · 오류는 서버 문서에 한 번만 있다
- 시안: 메인 시안 ㉗-b의 이메일 줄(값 옆 "인증됨"). 인증 단계 화면과 링크 페이지는 시안에 없어 디자인 시스템의 시트 · 입력 · 버튼 · 글자 · 토스트로 가장 작게 조립했다(제안, 시안 확정 전)
- 사용자 결정(2026-11-11): 인증은 Firebase(이메일 링크 · 문자 코드), 인증한 값은 비공개로 시작, 서버 인증 성공 뒤 클라이언트가 Firebase 사용자를 지운다(서버에 관리 키 없음), 종류마다 하루 5번(성공만 셈)

## 공통

1. Firebase 인증을 마치면 ID 토큰을 받는다(`getIdToken()`). 5분 안에(`auth_time`) `POST /v1/profiles/me/email-verifications` 또는 `.../phone-verifications`에 `{idToken}`으로 보낸다. 서버는 토큰에서 주소 · 번호를 읽고, 성공하면 바뀐 내 프로필(200)을 준다. 화면은 그 프로필로 캐시를 바꾼다.
2. 끝난 일(성공 또는 처음부터 다시 해야 하는 오류)이면 Firebase 사용자를 지우고(`user.delete()`) 로그아웃한다. 지우기가 실패해도 화면은 그대로 성공이다. 연결 실패 · 502(서버가 Firebase 공개 키를 받지 못함)는 같은 토큰으로 다시 보낼 수 있어 사용자를 남기고 "다시 시도"를 준다.
3. Firebase 로그인 상태는 브라우저에 남기지 않는다(`inMemoryPersistence`). Dearby 로그인과 따로다. 새로 고치면 메모리의 Firebase 로그인이 사라져 그 인증은 처음부터 다시 한다.
4. 연락처 시트: 값이 저장된 값과 다르면(처음 넣을 때 포함) 고치기 대신 인증을 시작한다. 같은 값의 공개 여부 바꾸기와 지우기는 프로필 고치기다. 인증하는 값은 비공개로 시작하므로 이때 공개 줄을 숨기고 한 줄 안내를 둔다. 전화는 서버에 E.164로 저장되므로 입력 칸에는 국내 표기로 채우고, 같은 번호의 고치기에는 저장된 값 그대로 보낸다.
5. 줄: 인증됨이면 값 옆 "인증됨", 인증 안 됨이면 부제 "인증 안 됨"과 "인증하기"(같은 값으로 보내고 시트를 보낸 상태로 연다). 프로필 보기는 보이는 글자를 더하지 않고 화면 읽기 이름에만 "(인증됨)".
6. 고치기가 400 `EMAIL_` · `PHONE_CHANGE_REQUIRES_VERIFICATION`을 받으면(다른 기기에서 인증해 바뀐 뒤 낡은 값) 내 프로필을 다시 불러오고 "다른 곳에서 연락처가 바뀌었어요…"를 알린다. 인증 시트는 값이 낡았으니 닫는다.
7. Firebase 공개 설정(`NEXT_PUBLIC_FIREBASE_*` 네 값)이 없으면 인증은 시작하지 않고 "지금은 이메일을 바꿀 수 없어요"(전화는 "전화번호를")로 막는다.

## 이메일(Firebase 이메일 링크)

1. 새 주소 → `sendSignInLinkToEmail`(돌아올 주소 `${origin}/verify-email`, `handleCodeInApp: true`). 보낸 주소와 보낸 Dearby 계정 · 시각을 이 브라우저의 localStorage에 둔다(Firebase 문서의 권장. 링크를 열 때 그 주소로 로그인해야 하고, 같은 브라우저에서 열었다는 뜻이기도 하다).
2. 시트는 "{주소}로 인증 메일을 보냈어요"(다시 보내기 60초 제한, 다른 주소로 바꾸기). 시트를 닫아도 보낸 주소는 남고 줄의 "인증하기"로 이어진다(연필은 입력으로 연다). 다른 계정이 보낸 주소는 쓰지 않는다. 인증이 끝나면 시트가 스스로 닫히고 "이메일을 인증했어요" 토스트가 뜬다: 링크를 연 탭이 보낸 주소를 지우면 storage 이벤트로, 이 탭으로 돌아오면 포커스 · 가시성 이벤트로 프로필을 다시 불러와 그 주소가 인증됨인지 본다.
3. `/verify-email`(Firebase 링크가 돌아오는 곳): 읽자마자 주소의 쿼리(`apiKey` · `oobCode` · `mode` · `lang`)를 sessionStorage로 옮기고 `history.replaceState`로 지운다. 링크가 없거나 맞지 않으면 "링크가 올바르지 않아요".
4. Dearby에 로그인해야 이어 간다. 로그인하지 않았으면 로그인 시트를 띄우고(`openLogin('/verify-email')`) 로그인하면 sessionStorage의 링크로 이어 간다(디스코드는 같은 탭으로 돌아온다). 로그인한 계정에 프로필이 없으면 링크를 쓰기 전에 "프로필을 만든 뒤 메일의 링크를 다시 열어 주세요"(쓴 뒤에 서버가 404를 주면 링크를 다시 쓸 수 없어서).
5. 이 브라우저에서 같은 계정으로 보낸 링크면(저장된 주소와 계정이 맞는다) 바로 `signInWithEmailLink` → 토큰 → 서버로 이어 간다(버튼 없음). 아니면(다른 브라우저 · 휴대폰 메일 앱의 앱 안 브라우저 · 다른 계정) 받은 주소를 입력받는다. 주소가 맞지 않으면 링크는 쓰이지 않았으니 다시 입력받는다.
6. 결과: 성공 "인증했어요"와 주소, 링크가 만료됐거나 이미 쓰임 "링크가 만료됐거나 이미 쓰였어요. 프로필 수정에서 인증 메일을 다시 받아 주세요", 서버의 오류는 문장으로, 연결 실패 · 502는 "다시 시도". 결과가 나오면 제목으로 초점을 옮긴다. 이미 인증한 주소(409)는 성공으로 친다(앞서 서버가 받았는데 응답을 잃고 다시 보낸 경우).

근거(다른 기기 · 로그인 안 됨 처리):

- 버튼 확인 단계를 두지 않았다. 옛 SMTP 링크는 누르는 순간 남의 프로필에 내 주소가 붙을 수 있어 버튼이 필요했지만, Firebase 링크는 저장된 주소가 있는 브라우저에서만 자동으로 진행하고(그 브라우저의 사용자가 보낸 것) 메일 검사기가 열어도 주소가 없어 링크가 소비되지 않는다. 주소 입력 단계가 곧 확인이고 "인증하면 내 프로필의 이메일이 그 주소로 바뀌어요"를 적는다.
- 저장하는 값에 보낸 Dearby 계정 id를 둔다. 공용 PC에서 A가 보낸 링크를 B 계정으로 로그인해 열면 A의 주소가 B의 프로필에 인증됨으로 붙을 수 있어서다(서버 문서의 "토큰은 계정에 묶이지 않는다" 한계가 실제로 일어나는 길). 계정이 다르면 자동으로 잇지 않고 주소를 입력받는다.
- 이 브라우저에 보낸 주소를 남기는 기간은 1시간이다(그 뒤에는 주소를 다시 입력받는다). Firebase 링크의 실제 수명은 확인하지 못했고, 만료는 Firebase 오류(`auth/invalid-action-code` · `auth/expired-action-code`)로 알린다.

## 휴대폰(Firebase 문자 코드)

1. 새 번호: `010-1234-5678` · `01012345678` · `+82 10 …` · `+82 010 …`을 E.164(`+82…`)로 바꾼다. 010(뒤 8자리)과 011 · 016 · 017 · 018 · 019만 받고 아니면 "한국 휴대폰 번호를 입력해 주세요(예: 010-1234-5678)".
2. "문자 코드 받기"를 누르면 보이지 않는 reCAPTCHA를 만들고(누른 순간에, 보낸 직후 지운다) `signInWithPhoneNumber`. 이미지 확인이 필요하면 reCAPTCHA가 스스로 띄운다(시트 안에서도 눌리고 시트가 닫히지 않게 처리했다). 배지는 숨기고 그 조건으로 reCAPTCHA 보호 문구와 Google 개인정보처리방침 · 서비스 약관 링크를 입력 화면과 코드 화면에 보인다.
3. 시트는 코드 입력으로 바뀐다("{010-…}로 보낸 6자리 코드"): 숫자 키보드, 한 번에 붙여넣기(숫자만 남김), `autocomplete="one-time-code"`. 확인하면 Firebase 코드 확인 → ID 토큰 → 서버(5분 안).
4. 오류: 코드가 틀리면 "코드가 맞지 않아요"와 입력을 비우고 초점. 코드가 만료되면 확인을 막고 새 코드를 받게 한다. 서버의 오류(`PHONE_TOKEN_INVALID` · `PHONE_TOKEN_ALREADY_USED` 등)는 새 코드를 받게 한다. 서버가 일시 장애(연결 실패 · 502)면 "다시 시도"로 같은 인증을 다시 보낸다. `PHONE_NUMBER_NOT_SUPPORTED`는 "한국 휴대폰 번호만 인증할 수 있어요", 409는 성공으로 친다, 429는 남은 시간(`retryAfterSeconds`, 초 · 분 · 시간).
5. 다시 받기는 보낸 뒤 60초 막고(Firebase도 따로 제한한다), 다른 번호로 바꾸기는 입력으로 돌아간다(방금 번호를 채운다). 시트를 닫아도 진행 상태는 남아(5분 안) 인증 안 됨 줄의 "인증하기"를 누르면 다시 보내지 않고 코드 입력이 이어진다(연필은 공개 여부 바꾸기 · 지우기를 가리지 않게 입력으로 연다). 그 줄의 "인증하기"는 번호를 E.164로 바꿀 수 있으면 바로 문자를 보내고 코드 입력으로 열고, 옛 표기라 바꿀 수 없으면 입력 단계로 연다.
6. Firebase 오류 문장: 형식이 맞지 않는 번호, 너무 많은 요청, 오늘 한도 초과, 사람인지 확인하지 못함, 연결 확인, 지금은 이 방법으로 인증할 수 없음(`auth/operation-not-allowed`는 SMS 지역 정책일 수 있다) 등. 모르는 오류는 "인증하지 못했어요. 다시 시도해 주세요".

## 소속 인증(서버 #264)

설정 › 소속(`/settings/affiliations`)의 기관 메일 인증도 같은 Firebase 이메일 링크다. 다른 점만 적는다.

- 시트 "소속 인증": 조직 찾기(`GET /v1/organizations?q=`, "학과 · 팀처럼 가장 아래 조직을 골라요") → 기관 메일 → "인증 메일 보내기". 링크는 `/verify-affiliation?organizationId={조직 id}`로 돌아온다(iOS #151 · Android #156과 같은 주소라 앱이 있으면 앱 링크로 앱이 받는다. 앱은 쿼리 없이 보낸다). 보낸 주소 · 계정 · 조직은 `dearby-affiliation-pending`(1시간)에 둔다
- 보낸 뒤 시트는 "다시 보내기(60초)" · "다른 주소로 바꾸기"이고 내 소속을 5초마다 다시 받아 그 조직이 인증되면 닫고 "○○ 소속을 인증했어요" 토스트. 기한이 지난 소속을 누르면 그 조직의 메일 단계로 연다(다시 인증)
- 링크 페이지 `/verify-affiliation`은 같은 화면(`VerifyEmailFlow`의 `affiliation`)이고 프로필이 없어도 된다. 조직은 `organizationId` 쿼리, 없으면 이 브라우저에 남긴 보낸 기록에서 읽고, 둘 다 없으면(앱이나 다른 브라우저에서 보낸 링크) "어느 조직의 인증인지 알 수 없어요. 인증 메일을 보낸 기기에서 링크를 열어 주세요". 쿼리의 oobCode는 지우고 조직 id만 남긴다. 끝내기는 `POST /v1/affiliations {organizationId, idToken}` 뒤 Firebase 사용자 지우기(같은 규칙). 결과 "소속을 인증했어요" · "… 1년 뒤에 다시 인증해요"와 "내 소속 보기"
- 오류: `EMAIL_DOMAIN_MISMATCH` "이 조직의 메일 주소가 아니에요 …", `ORGANIZATION_NOT_LEAF`, `ORGANIZATION_HAS_NO_DOMAIN` "이 조직은 아직 메일로 인증할 수 없어요", `CLUB_USES_PARTICIPATION`, 503 `EMAIL_VERIFICATION_DISABLED` "지금은 소속을 인증할 수 없어요", 링크가 다 쓰였으면 "… 설정 › 소속에서 인증 메일을 다시 받아 주세요". 그 밖은 이메일 인증의 문장
- 설정 › 소속 화면: 인증한 소속(조직 · "상위 › …" · @도메인 · "…까지" 또는 "기한이 지났어요"와 "다시 인증", × 지우기는 확인 대화상자), 동아리 소속(참가 기록, 본인 기록이면 "본인이 기록함"), 동아리 등록 요청(이름 · 공식 링크 https · 소개 · 교내면 대학 고르기)과 내 요청(검토 중 · 등록됨(누르면 그 조직) · 반려와 까닭). 웹 구현 `features/affiliation`, `entities/affiliation`, `views/settings/ui/AffiliationSettingsPage.tsx`

## 웹 구현

| 무엇 | 어디 |
| --- | --- |
| Firebase SDK 감쌈(동적 import, 메모리 로그인, 이메일 링크 · 문자) | `src/shared/lib/firebase.ts` |
| 서버 호출(`POST …-verifications`) | `src/entities/profile/api/contact-verification.ts` |
| 인증 끝내기(서버 호출 + Firebase 사용자 지우기), 보낸 주소 보관 | `entities/profile/model/use-finish-verification.ts` · `use-pending-email.ts` · `lib/email-pending.ts` |
| 번호 변환, 오류 문장 · 판정 | `entities/profile/lib/phone.ts` · `lib/contact-verification.ts` |
| 연락처 시트: 입력 · 인증 시작 분기 | `features/edit-profile/model/use-entry-form.ts` · `lib/verify-rules.ts` · `ui/EntryForm.tsx` |
| 보낸 상태 · 코드 입력 | `features/edit-profile/model/use-contact-verification.ts` · `use-email-sent.ts` · `use-phone-code.ts` · `ui/EmailSent.tsx` · `ui/PhoneCode.tsx` |
| 링크 페이지 | `src/app/verify-email/page.tsx`(서버) · `src/views/verify-email`(서버 틀 + 잎 클라이언트 `VerifyEmailFlow` + `model/use-verify-email.ts`) |
| 헤더 | `next.config.ts` |
| reCAPTCHA 배지 · iframe | `src/app/globals.css` · `shared/ui/adaptive-sheet.tsx` |

## 한계 · 남은 확인

로컬에서는 서버 PR #166의 시험 키 장치(직접 서명한 토큰)와, 브라우저의 Firebase REST · reCAPTCHA 스크립트를 가짜로 바꿔 실제 SDK 코드 경로를 돌렸다. 아래는 실제 Firebase로만 확인할 수 있다(배포 뒤).

- 이메일 링크 로그인 토큰의 `firebase.sign_in_provider` 값이 `password`인지(서버 문서도 확인하지 못했다고 적음), 메일 링크의 실제 모양(`firebaseapp.com`의 `/__/auth/action`을 거쳐 `continueUrl` 뒤에 `apiKey` · `oobCode` · `mode` · `lang`이 붙는지), 링크 수명, 주소 대소문자 정리(서버는 글자 그대로 비교한다), 링크에 다른 주소를 넣었을 때 실제 오류 code(`auth/invalid-email`로 가정)
- Firebase 콘솔: 이메일/비밀번호 + 이메일 링크 로그인 켜기, 승인된 도메인(웹 주소), 전화 로그인 켜기, SMS 지역 정책(한국만), 예산 알림, API 키의 웹사이트 제한을 두었다면 `dearby.wid.io.kr`와 로컬 주소
- reCAPTCHA 이미지 확인이 열린 시트 안에서 실제로 눌리고 키보드 · 음성 확인이 되는지(가짜로는 iframe을 붙여 마우스로 누르기와 시트가 닫히지 않는 것만 보았다. Radix 시트가 초점을 시트 안으로 되돌려 키보드가 막히면, 문자를 보내는 동안 시트를 닫았다가 코드 단계로 다시 여는 방식으로 바꾼다), 휴대폰 메일 앱의 앱 안 브라우저(저장소가 달라 주소를 다시 입력받고 Dearby 로그인도 다시 해야 하며, 구글 로그인이 웹뷰에서 막힐 수 있다)
- 실제 SMS 발송 · 코드 수명 · 한도, 보이지 않는 reCAPTCHA가 점수가 낮으면 이미지 확인을 띄우는 빈도

알려진 한계:

- `oobCode`는 Firebase가 정한 쿼리로 와서 첫 페이지 요청과 함께 호스팅 로그에 남을 수 있다(한 번만 쓰이고 사용하려면 주소도 알아야 해 위험은 낮다). 읽자마자 `history.replaceState`로 지우지만 브라우저 방문 기록과 주소창 자동 완성에는 원래 주소가 남는다. 페이지는 Referer에 경로 · 쿼리를 싣지 않는다(`strict-origin`).
- 링크를 sessionStorage에 두는 동안(로그인하러 다녀오는 중) 같은 출처의 스크립트가 읽을 수 있다. 쓰이거나 쓸 수 없게 되면 지운다.
- Firebase 사용자 지우기를 못 하면(탭을 닫음 등) Firebase 사용자 목록에 번호 · 주소가 남는다(서버 문서 "한계").
- `sendSignInLinkToEmail` · 문자 발송은 웹 API 키만 있으면 누구나 부를 수 있는 공개 API라 우리 프로젝트 이름으로 보내게 할 수 있다. 서버로 막을 수 없어 Firebase 쪽 제한 · App Check · 예산 알림으로 대응한다(운영 몫).
- 인증하는 번호 · 주소가 Firebase(구글)와 reCAPTCHA를 거친다. 개인정보 처리방침의 위탁 문구에 넣을지는 정해야 한다(서버 문서 "정할 것").
