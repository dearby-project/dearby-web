import { cn, KINDS, KindLabel } from '@dearby/design-system';
import type { ProgramKind } from '../model/types';

// 디자인 시스템(고정 커밋)의 종류 목록에 없는 종류의 이름(docs/api/program.md "종류" 표)
const EXTRA_LABEL: Partial<Record<ProgramKind, string>> = {
  HACKATHON: '해커톤',
  LECTURE: '강연',
  OTHER: '기타',
};

/** 디자인 시스템 목록에 있는 종류인지. 없는 종류를 KindLabel에 넘기면 멈춘다 */
export const isKnownKind = (kind: string): kind is keyof typeof KINDS =>
  kind in KINDS;

/**
 * 종류 라벨. 디자인 시스템 목록에 있는 종류는 KindLabel 그대로이고, 없는 종류(해커톤 · 강연 · 기타)는 아이콘 없이 이름만 같은 모양으로 그린다.
 * 디자인 시스템에 세 종류가 더해지면 이 부품과 isKnownKind는 필요 없다
 */
export function KindText({
  kind,
  className,
}: {
  kind: ProgramKind;
  className?: string;
}) {
  if (isKnownKind(kind)) return <KindLabel kind={kind} className={className} />;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[3px] whitespace-nowrap text-micro font-semibold leading-none text-muted-foreground',
        className,
      )}
    >
      {EXTRA_LABEL[kind] ?? '기타'}
    </span>
  );
}
