# 팔로우 흐름

조직 페이지와 시리즈(서버의 프로그램) 페이지의 팔로우, 설정의 "팔로우한 곳", 새 모집 알림을 누르면 가는 곳을 적는다. 앱(iOS · Android)이 같은 흐름을 만들 수 있게 쓰고 웹 구현 파일은 맨 아래에 둔다.

- 계약: dearby-contracts `product/02-states-policies.md`의 "팔로우"(2026-11-17 사용자 결정). 계약의 "시리즈"가 웹 · 서버의 프로그램이다
- 서버: [팔로우 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/follow.md)(서버 #285) · [알림 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/notification.md)의 `NEW_RECRUITMENT`
- 누가 팔로우했는지는 어디에도 보이지 않는다(호스트에게도). 보이는 것은 수뿐이다

## 팔로우 단추와 팔로워 수

조직 화면과 프로그램 화면의 머리에 둔다([프로그램 · 조직 흐름](program.md)).

| 자리 | 내용 |
| --- | --- |
| 로고 줄 오른쪽 | 단추. 팔로우하지 않았으면 민트 채움 "팔로우"(`addCircle` 아이콘), 하고 있으면 윤곽선 "팔로잉"(`check` 아이콘) |
| 이름 아래 | "팔로워 12명"(숫자는 굵게, 천 단위 쉼표). 조직은 경로 줄 아래, 프로그램은 분야 칩 아래이고 개수 줄 바로 위다 |

- 누르면 바로 바뀐다(수도 1 더하고 뺀다). `PUT /v1/organization-follows/{id}` · `/v1/program-follows/{id}`가 되면 응답의 `followerCount`로 수를 맞추고, 취소는 `DELETE`(204)라 다시 받는다
- 실패하면 단추와 수를 되돌리고 토스트 "팔로우를 바꾸지 못했어요. 다시 시도해 주세요"(서버 안내가 있으면 그것)
- 되면 토스트 "팔로우했어요. 새 모집이 열리면 알려 드려요" · "팔로우를 취소했어요"
- 로그인하지 않았으면 누를 때 로그인 시트를 연다(`following`이 `null`). 로그인하지 않아도 수는 보인다
- 첫 그림은 서버 컴포넌트가 토큰 없이 받은 수라 `following`이 `null`이다. 로그인했으면 같은 주소(`GET /v1/organizations/{id}` · `/v1/programs/{id}`)를 토큰을 붙여 다시 받아 `following`을 채운다. 받는 동안은 단추를 누를 수 없다(수는 그대로 보인다)
- 개설자 보기(내가 연 프로그램)에서 단추 자리는 "새 회차 열기"가 차지한다. 팔로워 수는 그대로 보인다
- 화면 읽기 이름은 "{이름} 팔로우" · "{이름} 팔로잉"이다
- 팔로우마다의 알림 수준은 없다(계약에 없음). 새 모집 알림은 설정 › 알림의 "새 모집 알림"으로 끈다(푸시만, 목록에는 남는다)

## 설정 › 팔로우한 곳

`/settings/follows`, 로그인해야 열린다. 설정의 첫 묶음에서 "소속"과 "차단한 사람" 사이의 줄(`addCircle` 아이콘)이다. 서버 `GET /v1/follows/me`(조직과 시리즈, 각각 팔로우한 최근 순, 쪽 없음).

- 묶음 "조직"과 "시리즈". 비어 있는 묶음은 그리지 않는다
- 줄: 썸네일(조직은 로고 · 자동 아이콘, 시리즈는 프로그램 썸네일), 이름, 시리즈는 아래에 여는 쪽 이름. 줄을 누르면 그 조직 · 시리즈 페이지
- 줄 오른쪽 윤곽선 "팔로잉"(화면 읽기 이름 "{이름} 팔로우 취소")을 누르면 묻지 않고 바로 취소한다(`DELETE`). 되면 줄이 빠지고 토스트 "{이름} 팔로우를 취소했어요", 초점은 `rescueFocusSoon`이 맡는다. 실패하면 토스트 "취소하지 못했어요. 다시 시도해 주세요"
- 둘 다 비면 "팔로우한 곳이 없어요. 조직이나 시리즈 페이지에서 팔로우하면 새 모집이 시작될 때 알려 드려요"
- 지금 열리지 않는 곳(숨긴 시리즈 · 연 사람이 탈퇴한 시리즈)은 서버가 빼 준다

## 새 모집 알림

서버가 팔로우한 조직 · 시리즈에 새 활동 · 새 회차의 모집이 시작되면 `NEW_RECRUITMENT`를 남긴다. 글은 서버가 짓는다("{시리즈}의 새 모집이 시작됐어요: {활동}" · "{조직}에서 {활동} 모집을 시작했어요").

- 알림 목록의 줄은 "열리면 알림"(`RECRUITMENT_OPENED`)과 같은 종류 배지(모집)이고, 누르면 `activityId`의 활동 상세(`/activities/{id}`)로 간다. `data`(`followed` · `programId` · `organizationId`)는 쓰지 않는다
- "열리면 알림"을 이미 건 활동이면 서버가 그 알림 하나만 보낸다

## 맞춤 대기열의 찜과 별개

맞춤 대기열 카드의 북마크 "찜"(2026-11-17: 예전 "관심 있어요"와 찜은 하나)은 팔로우와 따로다([홈 흐름](home.md) "맞춤 대기열"). 찜으로 팔로우를 걸지 않고 팔로우로 찜을 켜지 않는다. 팔로우한 조직 · 시리즈의 활동을 추천에서 더 위로 올리는 것은 서버가 한다.

## 웹 구현

| 무엇 | 어디 |
| --- | --- |
| 팔로우 API(페이지의 수와 내 팔로우 상태, 팔로우 · 취소, 내 팔로우) | `src/entities/follow/api/follow.ts` |
| 팔로우 단추 · 팔로워 수 | `src/features/follow/ui/FollowButton.tsx` |
| 조직 · 프로그램 화면의 머리 | `src/views/organization/ui/OrganizationPage.tsx`, `src/views/program/ui/ProgramPage.tsx` |
| 서버가 준 `followerCount` · `following` 칸 | `src/entities/organization/model/types.ts`, `src/entities/program/model/types.ts` |
| 팔로우한 곳(설정) | `src/views/settings/ui/FollowsPage.tsx`, 라우트 `src/app/settings/follows/` |
| 알림을 눌렀을 때 가는 곳 | `src/entities/notification/lib/notification.ts`의 `targetOf` |
