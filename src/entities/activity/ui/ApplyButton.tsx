import { Button } from '@dearby/design-system';
import type { ActivityRecord } from '../model/activity';

/**
 * 상세의 고정 CTA(시안 .cta). 서버가 준 링크로 새 창을 연다.
 * 모집 중이면 신청 링크(없으면 공식 안내)로 "신청하러 가기", 모집이 끝났거나 아직 열리지 않았으면 공식 안내로 "공식 안내 보기"(시안: "모집이 끝났으면 공식 안내 보기").
 * 열 링크가 없으면 누를 수 없다. 누를 수 없는 버튼은 반투명이라, 내용 위에 떠 있어도 뒤가 비치지 않게 바탕색 면을 깐다.
 * 앱에서 참여하는 활동(INSTANT · APPROVAL)은 바깥 링크가 없어 그리지 않는다(참여 흐름은 #126)
 */
export function ApplyButton({ activity }: { activity: ActivityRecord }) {
  if (activity.joinMode === 'INSTANT' || activity.joinMode === 'APPROVAL')
    return null;
  const open = activity.recruitmentStatus === 'OPEN';
  const url = open
    ? (activity.applyUrl ?? activity.officialUrl)
    : activity.officialUrl;
  const label = open ? '신청하러 가기' : '공식 안내 보기';
  return url ? (
    <Button asChild size="lg" block>
      <a href={url} target="_blank" rel="noreferrer">
        {label}
        <span className="sr-only">, 새 창</span>
      </a>
    </Button>
  ) : (
    <div className="rounded-[14px] bg-background">
      <Button size="lg" block disabled>
        {label}
      </Button>
    </div>
  );
}
