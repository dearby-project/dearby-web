import { Button } from '@dearby/design-system';

/**
 * 상세의 고정 CTA "신청하러 가기"(시안 .cta). 신청 주소(공식 사이트)가 있으면 새 창으로 열고, 없으면 누를 수 없다.
 * 누를 수 없는 버튼은 반투명이라, 내용 위에 떠 있어도 뒤가 비치지 않게 바탕색 면을 깐다
 */
export function ApplyButton({ url }: { url?: string }) {
  return url ? (
    <Button asChild size="lg" block>
      <a href={url} target="_blank" rel="noreferrer">
        신청하러 가기
      </a>
    </Button>
  ) : (
    <div className="rounded-[14px] bg-background">
      <Button size="lg" block disabled>
        신청하러 가기
      </Button>
    </div>
  );
}
