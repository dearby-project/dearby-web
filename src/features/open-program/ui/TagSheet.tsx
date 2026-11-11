'use client';

import { useState } from 'react';
import {
  Button,
  Checkbox,
  Item,
  ItemContent,
  ItemGroup,
  ItemTitle,
  Sheet,
  Text,
} from '@dearby/design-system';
import { AdaptiveSheetContent, LoadError, LoadingRegion } from '@/shared/ui';

/** 프로그램마다 태그 10개까지(docs/api/program.md "항목") */
const MAX_TAGS = 10;

type Tag = { id: string; name: string };

/**
 * 태그 고르기 시트: 태그 사전에서 10개까지 고르고 완료로 폼에 넣는다. 열 때마다 폼의 값에서 시작한다.
 * 고른 순서가 붙인 순서다(서버가 그 순서로 돌려준다)
 */
export function TagSheet({
  open,
  onOpenChange,
  tags,
  selected,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tags: {
    data?: Tag[];
    isPending: boolean;
    isError: boolean;
    retry: () => void;
  };
  selected: string[];
  onDone: (tagIds: string[]) => void;
}) {
  const [draft, setDraft] = useState(selected);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(selected);
  }
  const full = draft.length >= MAX_TAGS;
  const toggle = (id: string) =>
    setDraft((current) =>
      current.includes(id)
        ? current.filter((tagId) => tagId !== id)
        : [...current, id],
    );
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="태그">
        <div className="flex flex-col gap-4 pb-1 pt-2">
          {tags.isPending ? (
            <LoadingRegion loading>
              <div className="h-40" />
            </LoadingRegion>
          ) : tags.isError ? (
            <LoadError
              message="태그를 불러오지 못했어요"
              onRetry={tags.retry}
            />
          ) : !tags.data?.length ? (
            <Text variant="body" tone="muted" className="py-6 text-center">
              고를 태그가 없어요
            </Text>
          ) : (
            <ItemGroup className="max-h-[50vh] overflow-y-auto">
              {tags.data.map((tag) => {
                const checked = draft.includes(tag.id);
                return (
                  <Item key={tag.id} asChild size="sm">
                    <label>
                      <ItemContent>
                        <ItemTitle>{tag.name}</ItemTitle>
                      </ItemContent>
                      <Checkbox
                        checked={checked}
                        disabled={!checked && full}
                        onCheckedChange={() => toggle(tag.id)}
                      />
                    </label>
                  </Item>
                );
              })}
            </ItemGroup>
          )}
          <Button
            size="lg"
            block
            onClick={() => {
              onDone(draft);
              onOpenChange(false);
            }}
          >
            완료
          </Button>
        </div>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
