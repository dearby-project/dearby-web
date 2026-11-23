'use client';

import { useId, useMemo, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Popover,
  PopoverAnchor,
  PopoverContent,
  Text,
} from '@dearby/design-system';
import { usePlaceDetails } from '../api/place';
import { matchUnits, PLACE_DETAIL_MAX } from '../lib/detail';

/** 한 번에 보일 층 · 호 후보 수(나머지는 글자를 적어 좁힌다) */
const SHOWN = 30;

/**
 * 상세주소(동 · 층 · 호): 고른 건물의 후보(도로명주소 상세주소)에서 고르거나 직접 적는다.
 * buildingId가 없으면(OSM 결과 · 상세주소 키 없음) 직접 적는 칸만 보인다. 고르거나 적으면 onApply로 알리고,
 * 쓰는 쪽(PlacePicker)이 장소 이름 뒤에 붙인다. 동이 여럿인 건물은 동부터 고른다.
 * 후보 목록은 주소 검색과 같이 입력 칸에 붙은 팝오버라 Esc는 목록만 닫는다(시트는 남는다)
 */
export function PlaceDetailField({
  buildingId,
  buildingName,
  applied,
  onApply,
}: {
  buildingId: string | null;
  /** 고른 건물 이름(동 고르기의 이름에만 쓴다) */
  buildingName: string | null;
  /** 지금 장소 이름에 붙어 있는 상세주소 */
  applied: string | null;
  onApply: (detail: string) => void;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const input = useRef<HTMLInputElement>(null);
  const [dong, setDong] = useState<string | null>(null);
  const [text, setText] = useState(applied ?? '');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const first = usePlaceDetails(buildingId, null);
  const byDong = usePlaceDetails(buildingId, dong, dong !== null);
  const dongs = first.data?.dongs ?? [];
  const current = dong === null ? first : byDong;
  const units = useMemo(() => current.data?.units ?? [], [current.data]);
  const matched = useMemo(() => matchUnits(units, text), [units, text]);
  const matches = matched.slice(0, SHOWN);
  const shown = open && matches.length > 0;
  const needDong = dongs.length > 1 && dong === null;

  const apply = (detail: string) => {
    const value = detail.trim().slice(0, PLACE_DETAIL_MAX);
    if (!value) return;
    onApply(value);
    setText(value);
    setOpen(false);
    setHighlight(-1);
  };

  const status =
    buildingId === null
      ? ''
      : current.isFetching
        ? '상세주소 후보를 찾는 중이에요'
        : current.isError
          ? '상세주소 후보를 불러오지 못했어요. 직접 적어 주세요'
          : needDong
            ? '동을 고르면 층 · 호 후보를 보여 드려요'
            : units.length === 0
              ? '이 건물은 상세주소 후보가 없어요. 직접 적어 주세요'
              : matched.length === 0
                ? '맞는 후보가 없어요. 적은 그대로 붙일 수 있어요'
                : `${matched.length === units.length ? '후보' : `맞는 후보 ${matched.length}곳 · 전체`} ${units.length}곳${current.data?.truncated ? ' 이상' : ''}. 적으면 좁혀지고, 방향키와 Enter로 골라요`;

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // 폼 안이라 Enter가 저장으로 번지지 않게 늘 막는다. 고른 후보가 없으면 적은 그대로 붙인다
    if (event.key === 'Enter') {
      event.preventDefault();
      const unit = shown ? matches[highlight] : undefined;
      apply(unit ? unit.label : text);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (matches.length === 0) return;
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlight((index) =>
        index === -1
          ? step === 1
            ? 0
            : matches.length - 1
          : (index + step + matches.length) % matches.length,
      );
    } else if (event.key === 'Escape' && shown) {
      // 후보 목록만 닫는다(Radix가 가장 위 층인 목록을 먼저 닫아 시트는 남는다)
      setOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-border p-3">
      {dongs.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <Text as="p" variant="caption" tone="muted" id={`${id}-dongs`}>
            {`${buildingName ? `${buildingName}의 ` : ''}동`}
          </Text>
          <div
            role="group"
            aria-labelledby={`${id}-dongs`}
            className="flex max-h-[136px] flex-wrap gap-1.5 overflow-y-auto p-0.5"
          >
            {dongs.map((d) => (
              <Button
                key={d.name}
                type="button"
                size="sm"
                variant={d.name === dong ? 'default' : 'outline'}
                aria-pressed={d.name === dong}
                onClick={() => {
                  setDong(d.name);
                  setText(d.label);
                  setHighlight(-1);
                  setOpen(true);
                  input.current?.focus();
                }}
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>
      )}
      <Field>
        <FieldLabel htmlFor={`${id}-detail`}>
          상세주소 (동 · 층 · 호)
        </FieldLabel>
        <div className="flex items-center gap-2">
          <Popover open={shown} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
              <div className="min-w-0 flex-1">
                <Input
                  ref={input}
                  id={`${id}-detail`}
                  role={buildingId ? 'combobox' : undefined}
                  aria-expanded={buildingId ? shown : undefined}
                  aria-controls={buildingId ? listId : undefined}
                  aria-autocomplete={buildingId ? 'list' : undefined}
                  aria-activedescendant={
                    shown && highlight >= 0 && matches[highlight]
                      ? `${id}-unit-${highlight}`
                      : undefined
                  }
                  aria-describedby={`${id}-status`}
                  enterKeyHint="done"
                  placeholder="예: 3층 302호"
                  value={text}
                  maxLength={PLACE_DETAIL_MAX}
                  autoComplete="off"
                  onChange={(event) => {
                    setText(event.target.value);
                    setHighlight(-1);
                    setOpen(true);
                  }}
                  onFocus={() => setOpen(true)}
                  onBlur={() => setOpen(false)}
                  onKeyDown={onKeyDown}
                />
              </div>
            </PopoverAnchor>
            <PopoverContent
              align="start"
              className="max-h-[min(40dvh,18rem)] w-(--radix-popover-trigger-width) overflow-y-auto p-1"
              // 초점은 입력 칸에 둔다(타자를 이어 치고 화살표로 고른다)
              onOpenAutoFocus={(event) => event.preventDefault()}
              onCloseAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={(event) => {
                if (input.current?.contains(event.target as Node))
                  event.preventDefault();
              }}
            >
              <ul
                id={listId}
                role="listbox"
                aria-label="상세주소 후보"
                className="flex flex-col"
              >
                {matches.map((unit, index) => (
                  <li
                    key={unit.label}
                    id={`${id}-unit-${index}`}
                    role="option"
                    aria-selected={index === highlight}
                    // 입력 칸의 초점을 빼앗지 않고 고른다
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => apply(unit.label)}
                    onMouseMove={() => setHighlight(index)}
                    className="flex min-h-11 cursor-default items-center rounded-[10px] px-3 py-2 aria-selected:bg-accent"
                  >
                    <Text as="span" variant="body">
                      {unit.label}
                    </Text>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={text.trim() === '' || text.trim() === applied}
            onClick={() => apply(text)}
          >
            이름에 붙이기
          </Button>
        </div>
        <FieldDescription id={`${id}-status`} role="status" aria-live="polite">
          {applied
            ? `장소 이름 뒤에 "${applied}"를 붙였어요. ${status}`.trim()
            : status ||
              '건물 안의 위치를 적으면 장소 이름 뒤에 붙여요 (예: 3층 302호)'}
        </FieldDescription>
      </Field>
    </div>
  );
}
