import { Text } from '@dearby/design-system';

/**
 * 맞춤 대기열을 다 봤을 때(시안 ㉒-b): 일러스트 + 제목 + 보조 문구 한 묶음이 상단 바 아래부터 행동 줄 위까지의 정중앙에 온다.
 * 일러스트(청록 · 민트 입체: 체크 배지와 겹친 카드 더미, 높이 280)는 시안에 그림으로만 있고 디자인 시스템에 자산이 없어 자리만 둔다
 */
export function QueueEnd() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div aria-hidden className="mb-2 size-[280px] max-h-[40%] shrink" />
      <Text variant="section" className="mb-2">
        오늘 대기열을 다 봤어요
      </Text>
      <Text as="p" variant="body" tone="muted">
        내일 새 프로그램을 골라 드려요
      </Text>
    </div>
  );
}
