'use client';

import { useState, type RefObject } from 'react';
import { Icon, ItemGroup, ListRow, type IconName } from '@dearby/design-system';
import { ConfirmDialog } from '@/shared/ui';
import { DISCORD, GITHUB, startConnect } from '../model/connect';

/** 연결해서 넣는 종류와 그 제공자. 나머지는 값을 입력한다 */
const PROVIDERS: Record<string, typeof GITHUB> = {
  github: GITHUB,
  discord: DISCORD,
};

/**
 * 추가에서 종류 고르기(연락처 · SNS 시트가 함께 쓴다): 아이콘 · 이름 줄. 입력 종류는 값 넣기로 넘어가고,
 * 연결 종류(GitHub · 디스코드)를 고르면 그 서비스 화면으로 떠난다(저장하지 않은 입력이 있으면 한 번 묻는다)
 */
export function KindChoice<K extends string>({
  listRef,
  choices,
  icon,
  label,
  unsaved,
  onChoose,
}: {
  listRef: RefObject<HTMLDivElement | null>;
  choices: K[];
  icon: (kind: K) => IconName;
  label: (kind: K) => string;
  unsaved: boolean;
  onChoose: (kind: K) => void;
}) {
  // 묻는 대화상자가 닫히는 동안에도 제목이 남게 고른 종류와 열림을 따로 둔다
  const [leaving, setLeaving] = useState<K | null>(null);
  const [asking, setAsking] = useState(false);
  const connect = (kind: K) => void startConnect(PROVIDERS[kind]);
  return (
    <div ref={listRef} className="min-h-0 overflow-y-auto pt-2">
      <ItemGroup>
        {choices.map((kind) => {
          const linked = kind in PROVIDERS;
          return (
            <ListRow
              key={kind}
              media={<Icon name={icon(kind)} className="size-[22px]" />}
              title={label(kind)}
              trailing={
                <>
                  {linked && '연결'}
                  <Icon name="chevronRight" className="size-4" />
                </>
              }
              onClick={() => {
                if (!linked) return onChoose(kind);
                if (!unsaved) return connect(kind);
                setLeaving(kind);
                setAsking(true);
              }}
            />
          );
        })}
      </ItemGroup>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={leaving ? `${label(leaving)} 연결` : ''}
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 연결"
        variant="destructive-fill"
        onConfirm={() => leaving && connect(leaving)}
      />
    </div>
  );
}
