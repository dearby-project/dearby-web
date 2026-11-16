import { cn, Text } from '@dearby/design-system';
import { progressLabel, type Selection } from '@/entities/activity';

// 지금 단계의 빗금(색만으로 상태를 전하지 않게 무늬와 굵은 글자를 함께 쓴다). 민트 면 위에 청록 사선
const STRIPES = {
  backgroundImage:
    'repeating-linear-gradient(135deg, var(--primary) 0 3px, transparent 3px 7px)',
};

/**
 * 선발의 가로 진행 막대(계약 "선발 단계"): 단계마다 칸 하나. 지난 단계는 채우고, 지금 단계는 빗금으로 채워 이름을 굵게 적고,
 * 남은 단계는 옅게 두고, 탈락한 단계는 빨강으로 채워 이름에 줄을 긋는다. 단계별 날짜는 넣지 않는다(펼친 목록에 있다).
 * 화면 읽기에는 그림 하나로 "3단계 중 2단계, 코딩테스트, 결과 대기"처럼 읽힌다
 */
export function ProgressBar({ selection }: { selection: Selection }) {
  return (
    <div
      role="img"
      aria-label={progressLabel(selection)}
      className="flex gap-1.5"
    >
      {selection.stages.map((stage) => (
        <div key={stage.id} aria-hidden className="min-w-0 flex-1">
          <span
            className={cn(
              'block h-1.5 rounded-full',
              stage.status === 'PASSED' && 'bg-primary',
              stage.status === 'CURRENT' && 'bg-mint',
              stage.status === 'FAILED' && 'bg-destructive',
              (stage.status === 'UPCOMING' || stage.status === null) &&
                'bg-border',
            )}
            style={stage.status === 'CURRENT' ? STRIPES : undefined}
          />
          <Text
            as="span"
            variant="caption"
            block
            truncate
            tone={
              stage.status === 'UPCOMING' || stage.status === null
                ? 'muted'
                : stage.status === 'FAILED'
                  ? 'destructive'
                  : 'default'
            }
            weight={stage.status === 'CURRENT' ? 'bold' : 'regular'}
            className={cn(
              'mt-1.5',
              stage.status === 'FAILED' && 'line-through',
            )}
          >
            {stage.name}
          </Text>
        </div>
      ))}
    </div>
  );
}
