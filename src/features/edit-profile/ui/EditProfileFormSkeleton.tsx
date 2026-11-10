'use client';

import {
  Field,
  FieldContent,
  FieldGroup,
  Skeleton,
  TextSkeleton,
} from '@dearby/design-system';

// 프로필 수정 화면과 그 화면으로 가는 동안(AppShell의 도착 화면)이 함께 쓴다. 홈의 첫 JS에도 실리니 폼과 다른 파일에 둔다

/**
 * 불러오는 동안의 프로필 수정(EditProfileForm과 같은 묶음): 사진 원과 "사진 바꾸기" 자리, 핸들 한 줄(스위치 없음), 기본 세 줄(이름은 스위치 없음).
 * 그 아래 연락처 · SNS · 링크 묶음은 넣은 것에 따라 줄 수가 달라 그리지 않는다
 */
export function EditProfileFormSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2.5">
        <Skeleton className="size-24 rounded-full" />
        <TextSkeleton variant="body" className="w-20" />
      </div>
      <TextSkeleton variant="caption" className="w-48 px-1" />
      <FieldGroup className="flex min-h-11 items-center justify-between px-4 py-2">
        <TextSkeleton variant="bodyLarge" className="w-12" />
        <TextSkeleton variant="body" className="w-28" />
      </FieldGroup>
      <div className="flex flex-col gap-1.5">
        <TextSkeleton variant="caption" className="w-14 px-4" />
        <FieldGroup>
          {[false, true, true].map((toggle, i) => (
            <RowSkeleton key={i} toggle={toggle} />
          ))}
        </FieldGroup>
      </div>
    </div>
  );
}

/** 불러오는 동안의 묶음 안 한 줄(Row와 같은 칸): 이름·값 두 줄과 공개 스위치 자리(이름 줄처럼 스위치가 없으면 toggle={false}) */
function RowSkeleton({ toggle = true }: { toggle?: boolean }) {
  return (
    <Field className="flex-row items-center gap-3">
      <FieldContent className="min-w-0 gap-0.5">
        <TextSkeleton variant="caption" className="w-12" />
        <TextSkeleton variant="bodyLarge" className="w-40" />
      </FieldContent>
      {toggle && (
        <Skeleton className="h-[31px] w-[51px] shrink-0 rounded-full" />
      )}
    </Field>
  );
}
