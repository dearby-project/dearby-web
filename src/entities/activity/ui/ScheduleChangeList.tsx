import { Badge, Text } from '@dearby/design-system';
import { CHANGE_BADGE, type ScheduleChange } from '../lib/changes';

const VARIANT = {
  CANCELLED: 'destructive',
  CHANGED: 'mint',
  HOLIDAY: 'muted',
} as const;

/**
 * "바뀐 일정" 줄들(계약 02 "이 일정만으로 따로 고친 일정은 … 바뀐 일정으로 표시", "쉬는 날"): 줄마다 앞에 배지(취소 · 바뀜 · 쉬는 날),
 * 날짜, 일정 제목과 바뀐 것. 일정 카드 안과 시간표 화면 위에 놓는다. 비면 그리지 않는다
 */
export function ScheduleChangeList({
  changes,
  className,
}: {
  changes: ScheduleChange[];
  className?: string;
}) {
  if (changes.length === 0) return null;
  return (
    <section aria-label="바뀐 일정" className={className}>
      <Text as="p" variant="innerTitle" className="mb-2">
        바뀐 일정
      </Text>
      <ul className="flex flex-col gap-2">
        {changes.map((change) => (
          <li key={change.key} className="flex items-start gap-2">
            <Badge
              variant={VARIANT[change.kind]}
              size="sm"
              className="mt-px min-w-[52px] shrink-0 justify-center"
            >
              {CHANGE_BADGE[change.kind]}
            </Badge>
            <Text as="p" variant="caption" className="min-w-0 flex-1">
              <span className="font-semibold tabular-nums">{change.when}</span>
              {change.text && ' '}
              {change.text && (
                <span
                  className={
                    change.kind === 'CANCELLED'
                      ? 'text-muted-foreground line-through decoration-1'
                      : 'text-muted-foreground'
                  }
                >
                  {change.text}
                </span>
              )}
            </Text>
          </li>
        ))}
      </ul>
    </section>
  );
}
