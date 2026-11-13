import { Text } from '@dearby/design-system';
import { headJobLine } from '../lib/job-line';
import type { PublicProfile } from '../model/types';

/**
 * 프로필 머리의 직업 한 줄(시안 ㉗-a 이름 · 핸들 아래): `조직 · 직무 · 직급 외 N`(꼴은 lib/job-line). 주인이 공개를 끄면 서버가 비워 줘서 그릴 것이 없고,
 * 그때는 아무것도 그리지 않는다. 한 줄을 넘으면 말줄임
 */
export function JobLine({
  profile,
}: {
  profile: Pick<
    PublicProfile,
    'employmentStatus' | 'currentJobs' | 'jobSeeking'
  >;
}) {
  const line = headJobLine(profile);
  return (
    line && (
      <Text variant="body" lines={1} title={line}>
        {line}
      </Text>
    )
  );
}
