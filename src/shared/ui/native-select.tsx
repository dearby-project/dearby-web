import type { ComponentProps } from 'react';
import { Icon } from '@dearby/design-system';

/** 묶음 목록 행 오른쪽 값처럼 보이는 네이티브 select. 아직 고르지 않은 칸(필수인데 빈 값)은 흐리게 */
export function NativeSelect(props: ComponentProps<'select'>) {
  return (
    <span className="relative inline-flex items-center">
      <select
        {...props}
        className="min-h-11 cursor-pointer appearance-none rounded-sm bg-transparent py-1 pr-5 text-body-lg text-foreground outline-none invalid:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
      <Icon
        name="chevronDown"
        className="pointer-events-none absolute right-0 size-4 text-muted-foreground"
      />
    </span>
  );
}
