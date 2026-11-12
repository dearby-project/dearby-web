import { Badge, Text } from '@dearby/design-system';
import { jobLines } from '../lib/job-line';
import type { PublicProfile } from '../model/types';

/**
 * 프로필 머리의 직업(시안 ㉗-a · ㉗-i 이름 · 핸들 아래 직업 줄 자리): 현직업을 줄 하나씩 고른 순서로(꼴은 lib/job-line),
 * 그 아래 희망 직무를 "희망" 글자 뒤 테두리 배지로 잇는다(고른 하나가 배지 하나, 회색 채움 없음). 지금 상태만 있으면 그 글자 한 줄.
 * 주인이 공개를 끄면 서버가 비워 줘서 그릴 것이 없고, 그때는 아무것도 그리지 않는다
 */
export function JobLines({
  profile,
}: {
  profile: Pick<
    PublicProfile,
    'employmentStatus' | 'currentJobs' | 'desiredJobs'
  >;
}) {
  const lines = jobLines(profile);
  const { desiredJobs } = profile;
  if (lines.length === 0 && desiredJobs.length === 0) return null;
  return (
    <div className="flex flex-col gap-0.5">
      {lines.map((line, index) => (
        <Text key={index} variant="body" lines={1} title={line}>
          {line}
        </Text>
      ))}
      {desiredJobs.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Text as="span" variant="caption" tone="muted">
            희망
          </Text>
          {desiredJobs.map((job) => (
            <Badge key={job.id} variant="outline" size="sm">
              {job.name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
