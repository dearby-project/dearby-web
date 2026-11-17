# 지난 활동 추가 흐름

Dearby를 쓰기 전에 참여한 활동을 활동 기록에 넣는 흐름이다. 앱(iOS · Android)이 같은 흐름을 만들 수 있게 쓰고 웹 구현 파일은 맨 아래에 둔다.

- 계약: dearby-contracts `product/05-profile.md`의 "지난 활동 추가"(2026-11-17), DECISIONS 같은 날 두 줄(본인 기록도 신청 자격 · 동아리 등록 자격에 인정)
- 서버: [참가 기록 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/participation.md)의 "지난 활동 추가"(서버 #294), 알림 `CONFIRMATION_REQUESTED` · `CONFIRMATION_RESULT` · `PAST_ACTIVITY_REQUEST_RESULT`(서버 #295, [알림 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/notification.md))
- 신청 자격 판정(참가 중 · 수료자)은 서버에 아직 없어 클라이언트가 할 일이 없다

## 들어가는 곳

"지난 활동 추가" 줄(청록 + 아이콘의 묶음 줄, "Dearby를 쓰기 전에 참여한 활동을 남겨요")이 둘에 있다. 누르면 시트가 열린다(좁은 화면은 바텀시트, 넓은 화면은 가운데 대화상자).

| 곳 | 자리 |
| --- | --- |
| 내 활동(`/my-activities`) | 맨 위 |
| 내 프로필의 활동 이력 | "참여 중" · "지난 활동" 묶음 위 |

## 시트의 세 보기

1. **찾기**(첫 보기): 검색 칸 "활동 · 기수 이름". 입력이 300ms 멈추면 `GET /v1/activities?q=&includeEnded=true`(끝난 활동 · 지난 기수까지, 이름은 활동과 프로그램(시리즈) 이름 모두에서). 결과 줄은 활동 이름 · "조직 · 종류 · 기간"과 오른쪽 민트 "참여했어요" 버튼. 이미 남긴 활동은 버튼 대신 상태 배지("참여함" · "확인 기다리는 중" · "확인 안 됨" · "참여 중")이고 줄을 누르면 둘째 보기. 검색어가 비면 안내 한 줄과 "내가 적은 활동"(`GET /v1/past-activity-requests/me`: 요청 상태 · 반려 사유 · 기간, 대기 · 반려는 누르면 고치기, 이어진 것은 이은 활동 이름). 맨 아래에 늘 "목록에 없는 활동 추가"
2. **참여했어요**: 활동 한 줄, "수료했어요" 스위치(이벤트 종류는 없다), 버튼. `PUT /v1/my-activities/{id}/attendance {completed}`. 수집한 활동은 곧바로 참가 기록("본인이 기록함"), 호스트가 연 활동은 호스트에게 참여 확인 요청이라 토스트 "호스트에게 참여 확인을 요청했어요"와 함께 내 활동에서 "확인 기다리는 중"으로 보인다. 이미 남긴 활동은 "수료 바꾸기"와 "기록 지우기"(`DELETE …/attendance`), 확인 기다리는 요청은 "요청 거두기"(`DELETE /v1/my-activities/{id}`). 호스트가 거절한 요청은 "호스트가 확인하지 않았어요"와 거두기만. 신청해서 정해진 참가 기록(승인 상태가 있는 것)은 여기서 바꾸지 않는다
   - 409 문장: `USE_APPLICATION` "지금 모집 중인 활동이에요. 활동 화면에서 참여 신청을 해 주세요", `APPLICATION_EXISTS` "이미 신청한 활동이에요. 신청이 결정된 뒤에 남길 수 있어요", `APPLICATION_REJECTED` "거절된 신청이 있어 남길 수 없어요", `NOT_PROGRAM` "이벤트에는 수료가 없어요"
3. **목록에 없는 활동 추가**(`POST /v1/past-activity-requests`): 활동 이름(100자) · 조직(주최, 100자: 글을 적으면 확인된 조직 후보 칩이 뜨고 고르면 `organizationId` + 이름, 고르지 않으면 적은 이름 그대로) · 종류(프로그램 종류 여섯 뒤에 이벤트 종류 넷) · 기간(시작 연 · 월 필수, 끝은 "진행 중"이 기본, 시작은 이번 달까지, 끝은 시작과 같은 달 이상) · 링크(선택, https만) · "수료했어요"(이벤트 종류는 감춘다). 찾던 검색어는 이름 칸의 처음 글이 된다. 적자마자 토스트 "활동 기록에 남겼어요"

## 개인 기록 행

목록에 없는 활동의 개인 기록(서버 `kind: PERSONAL`, `activityId` · `activity`가 null)은 내 활동 · 프로필 활동 이력에 섞여 나온다. 활동 행과 같은 간결 행으로 링크 없이 그린다: 종류 · 첫 글자 썸네일 · 상태 글리프, 조직 줄, 이름, "기간 2024.03 ~ 2024.04", "수료(참여) 본인이 기록함", "요청 운영자가 확인하기 전이에요 / 반려됨 · 사유". 행을 누르면 고치기 시트(활동 이름 ~ 수료를 그대로 고치고, 아래 줄 휴지통으로 지운다). 운영자가 활동에 이으면 개인 기록이 아니라 그 활동의 참가 기록 행이 된다. 반려해도 기록은 개인 기록으로 남는다

- 홈의 내 활동 묶음은 개인 기록을 건너뛴다(서버 응답이 섞어 주므로 `activityId`가 null인 줄을 거른다). 호스트의 확인을 기다리는 참여 확인 요청은 내 활동 `status`가 `AWAITING_CONFIRMATION`이고(서버 #296, `?status=SELECTING`에 빠지므로 홈 "지원 중"에 오지 않는다) 내 활동 · 프로필에서 "확인 기다리는 중" 줄로 보인다(글리프는 선발 중과 같고 진행 막대는 없다). 거절되면 끝남이고 "호스트가 확인하지 않았어요"
- 시간표 · 홈 오늘 등 확정 참가자만 쓰는 목록(`status=PARTICIPATING,WAITING`)도 개인 기록을 건너뛴다
- 수집한 활동에 "참여했어요"로 남긴 기록은 수료가 아니어도 "참여 본인이 기록함" 줄이 붙는다(`attendedAt`)
- 명함으로 받은 활동 기록(참여 중인 활동 · 지난 활동, 받은 사람의 프로필 포함)의 개인 기록 줄은 `activity`가 null이라 링크 없는 줄이다. 보조 줄 "종류 · 기간 · (수료 ·) 본인이 기록함"

## 호스트: 참여 확인 요청

참여자 화면(`/open/activities/{id}/participants`, [호스팅 흐름](hosting.md) "참여자 관리") 맨 위에 "참여 확인 요청 n명" 묶음이 있다(요청이 있을 때만). 확인을 기다리는 것과 거절한 것("거절함" 배지)이 신청 순으로 있고, 선발 표시 · 발표 · "승인 대기" 목록에는 넣지 않는다(선발 단계에 서지 않는다). 줄은 사진 · 이름 · "@핸들 · 수료했다고 적었어요".

- 줄을 누르면 시트: 프로필, 신청한 때, 안내, "수료로 표시" 스위치(회원이 수료했다고 했으면 처음부터 켜짐, 이벤트에는 없다), "거절" | "확인". `PUT /v1/activities/{id}/confirmation-requests/{userId} {status, completed}`. 확인하면 참가자(수료는 호스트 표시가 된다), 거절은 거절. 거절한 요청은 다시 확인할 수 있다(확인 ↔ 거절). `participant.decide`가 없으면 두 버튼을 누를 수 없다

- 목록은 신청자 목록(`GET …/participants?includeConfirmationRequests=true`: 서버는 확인을 기다리는 요청을 기본으로 빼므로 켜서 받는다)의 `confirmationRequest` · `requestedCompletion`으로 가른다(`GET …/confirmation-requests`는 같은 줄을 주므로 따로 부르지 않는다). 확인한 요청은 "참여 중" 탭에 "참여 확인됨" 보조 줄로 보이고, 그 줄의 시트도 같은 확인 · 거절 시트("저장" · "거절", 수료 표시 바꾸기)다. 참여 확인 요청은 이 주소로만 결정한다(기존 승인 · 거절 주소는 409 `USE_CONFIRMATION_REQUEST`)

## 알림

| type | 누르면 |
| --- | --- |
| `CONFIRMATION_REQUESTED`(호스트에게) | 그 활동의 참여자 화면(위 "참여 확인 요청") |
| `CONFIRMATION_RESULT`(회원에게) | 활동 상세 |
| `PAST_ACTIVITY_REQUEST_RESULT`(회원에게) | 이었으면(`data.result: LINKED`) 활동 상세, 반려면 `/my-activities?past=requests`(내 활동에서 "지난 활동 추가" 시트가 열린 채, "내가 적은 활동"에서 반려 사유를 본다) |

배지는 앞의 둘이 결과(`result`), 호스트 알림은 열림(`open`) 모양이다.

## 웹 구현

| 일 | 파일 |
| --- | --- |
| 서버 칸 · 훅 | `src/entities/participation`(`model/types.ts`의 `PersonalActivity` · `MyEntry` · `PastActivityRequest`, `api/past-activity.ts`, `lib/personal.ts`), 신청자 확인은 `api/participants.ts`의 `useDecideConfirmation` |
| 시트 · 폼 · 개인 기록 행 | `src/features/past-activity` |
| 호스트 확인 | `src/features/manage-participants`(`ParticipantList`의 위 묶음, `ParticipantSheet`의 `ConfirmationActions`) |
| 명함 활동 기록 | `src/entities/card/lib/activity-line.ts`의 `cardActivityItem` |
| 알림 | `src/entities/notification/lib/notification.ts`의 `targetOf` |
| 연 · 월 고르기 | `src/shared/ui/year-month-select.tsx`(프로젝트 시트와 함께 쓴다) |
