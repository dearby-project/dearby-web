import {
  ActivityRowSkeleton,
  Card,
  CardTitle,
  RowList,
} from '@dearby/design-system';
import { EntityHeadSkeleton } from '@/shared/ui';

/** 조직 화면으로 가는 동안(pending-screens)의 모양 */
export function OrganizationPageSkeleton() {
  return (
    <div className="flex flex-col gap-7">
      <EntityHeadSkeleton />
      <Card>
        <CardTitle>프로그램</CardTitle>
        <RowList>
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
        </RowList>
      </Card>
    </div>
  );
}
