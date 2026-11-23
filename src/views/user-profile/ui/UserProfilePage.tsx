import { ProfileSummary, type PublicProfile } from '@/entities/profile';
import { UserSafetyMenu } from '@/features/block-user';
import { AppShell } from '@/widgets/app-shell';
import { HeldActivities } from './HeldActivities';

/**
 * 다른 사람 프로필(시안 ㉗-i 교환 전, /users/{핸들}): 주인이 공개로 켠 항목만 보인다. 비로그인도 볼 수 있다.
 * 데이터는 서버 컴포넌트(app/users/[handle])가 불러 넘긴다. 그 사람의 명함을 받았으면 아래 활동 이력(HeldActivities, 브라우저에서 토큰으로). 교환 요청은 명함 기능이 생긴 뒤 붙인다.
 * 머리 오른쪽은 공유하기(/users/{핸들}). 로그인했고 내가 아니면 ⋯ 하나에 공유하기 · 신고하기 · 차단하기(UserSafetyMenu)
 */
export function UserProfilePage({ profile }: { profile: PublicProfile }) {
  return (
    <AppShell
      title="프로필"
      actions={
        <UserSafetyMenu
          handle={profile.handle}
          name={profile.name}
          shareTitle={profile.name}
        />
      }
    >
      <ProfileSummary profile={profile} />
      <HeldActivities handle={profile.handle} />
    </AppShell>
  );
}
