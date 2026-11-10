import {
  ActivityRowSkeleton,
  Card,
  CardTitle,
  RowList,
} from '@dearby/design-system';
import { EntityHeadSkeleton } from '@/shared/ui';

/** 활동 묶음 카드의 자리: 제목과 행 스켈레톤. 개수를 아는 묶음만 그린다 */
export function BundleSkeleton({ title }: { title: string }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      <RowList>
        <ActivityRowSkeleton />
        <ActivityRowSkeleton />
      </RowList>
    </Card>
  );
}

/** 프로그램 화면으로 가는 동안(pending-screens)의 모양 */
export function ProgramPageSkeleton() {
  return (
    <div className="flex flex-col gap-7">
      <EntityHeadSkeleton />
      <BundleSkeleton title="모집 중" />
    </div>
  );
}
