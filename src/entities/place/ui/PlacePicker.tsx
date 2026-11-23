'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  Popover,
  PopoverAnchor,
  PopoverContent,
  Text,
} from '@dearby/design-system';
import { ApiError } from '@/shared/api';
import { useDebounced } from '@/shared/lib';
import { PlaceMap } from '@/shared/ui';
import { PLACE_QUERY_MIN, reversePlace, usePlaceSearch } from '../api/place';
import {
  PLACE_ADDRESS_MAX,
  PLACE_NAME_MAX,
  PLACE_SHORT_MAX,
  pickPlace,
} from '../lib/value';
import type { PlaceSearchItem, PlaceValue } from '../model/types';

/** 입력이 멈춘 뒤 이만큼(ms) 지나야 검색한다 */
const SETTLE = 300;

/** 검색을 못 했을 때의 글(429 · 502 · 그 밖). 주소를 글자로만 적어도 된다는 길을 늘 같이 알린다 */
function searchProblem(error: unknown) {
  if (error instanceof ApiError && error.status === 429)
    return '검색을 너무 자주 했어요. 잠시 뒤에 다시 해 주세요. 주소만 적어도 돼요';
  return '지금은 주소를 검색하지 못했어요. 주소만 적어도 돼요';
}

/**
 * 장소 고르기: 주소 검색 상자(결과 목록은 combobox · listbox), 장소 이름, 지도 미리보기.
 * - 결과를 고르면 주소 · 짧은 꼴 · 좌표가 채워지고 지도가 그 자리로 간다. 장소 이름 칸이 비어 있으면 건물 이름을 넣는다
 * - 지도를 누르거나 핀을 끌면 좌표만 옮긴다. 주소가 비어 있는데 처음 찍은 경우에만 그 점의 주소를 불러 주소 · 짧은 꼴을 채운다
 * - 주소 글자를 사람이 고치면 좌표를 비운다(옛 핀이 새 주소와 어긋나지 않게, 서버가 저장할 때 주소로 다시 찾는다)
 * - 위도 · 경도 칸은 없다(값은 폼 상태에 숫자로 있다)
 */
export function PlacePicker({
  id,
  value,
  onChange,
  legend = '장소(선택)',
  namePlaceholder,
}: {
  id: string;
  value: PlaceValue;
  onChange: (next: PlaceValue) => void;
  legend?: string;
  /** 장소 이름 칸이 비었을 때 보일 글(회차 예외처럼 물려받는 값을 보일 때) */
  namePlaceholder?: string;
}) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  const input = useRef<HTMLInputElement>(null);
  /** 사람이 주소 칸을 고치기 시작했는지(처음 열 때는 받은 주소로 검색하지 않는다) */
  const [typed, setTyped] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  /** 방금 고른 결과에 좌표가 없었다 */
  const [unlocated, setUnlocated] = useState(false);

  const query = value.address.trim();
  const settled = useDebounced(query, SETTLE);
  const search = usePlaceSearch(settled, { enabled: typed });
  const searching =
    query.length >= PLACE_QUERY_MIN &&
    (settled !== query || (search.isFetching && !search.data));
  const items = settled === query ? (search.data?.items ?? []) : [];
  const shown = typed && open && query.length >= PLACE_QUERY_MIN;
  const listId = `${id}-results`;

  const change = (patch: Partial<PlaceValue>) =>
    onChange({ ...latest.current, ...patch });

  const pick = (item: PlaceSearchItem) => {
    onChange(pickPlace(latest.current, item));
    setUnlocated(item.lat === null || item.lng === null);
    setTyped(false);
    setOpen(false);
    setHighlight(-1);
  };

  const pinAt = (lat: number, lng: number) => {
    const current = latest.current;
    const first = current.lat === null && !current.address.trim();
    onChange({ ...current, lat, lng });
    setUnlocated(false);
    if (!first) return;
    // 주소가 비어 있을 때 처음 찍은 점만 주소로 바꿔 채운다(늦게 온 답이 그사이 적은 주소를 덮지 않게)
    void reversePlace(lat, lng).then((item) => {
      const now = latest.current;
      if (!item || now.address.trim() || now.lat === null) return;
      onChange({
        ...now,
        address: item.address.slice(0, PLACE_ADDRESS_MAX),
        short: (item.short ?? '').slice(0, PLACE_SHORT_MAX),
      });
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // 폼 안에서 Enter가 저장으로 번지지 않게: 결과가 열려 있으면 고르고, 아니면 아무것도 하지 않는다
    if (event.key === 'Enter') {
      event.preventDefault();
      if (shown && items[highlight]) pick(items[highlight]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (items.length === 0) return;
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlight((index) => (index + step + items.length) % items.length);
    } else if (event.key === 'Escape' && shown) {
      // 결과 목록만 닫는다(Radix가 가장 위 층인 목록을 먼저 닫아 시트는 남는다)
      setOpen(false);
    }
  };

  const status = !shown
    ? ''
    : searching
      ? '주소를 찾는 중이에요'
      : search.isError
        ? searchProblem(search.error)
        : `검색 결과 ${items.length}개`;

  return (
    <FieldSet className="min-w-0">
      <FieldLegend>{legend}</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-address`}>주소</FieldLabel>
          <Popover open={shown} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
              <div>
                <Input
                  ref={input}
                  id={`${id}-address`}
                  role="combobox"
                  aria-expanded={shown}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    shown && highlight >= 0 && items[highlight]
                      ? `${id}-option-${highlight}`
                      : undefined
                  }
                  inputMode="search"
                  enterKeyHint="search"
                  placeholder="도로명 · 지번 · 건물 이름으로 찾기"
                  value={value.address}
                  maxLength={PLACE_ADDRESS_MAX}
                  autoComplete="off"
                  onChange={(event) => {
                    // 글자를 고치면 옛 핀 · 짧은 꼴은 새 주소와 어긋난다
                    change({
                      address: event.target.value,
                      short: '',
                      lat: null,
                      lng: null,
                    });
                    setTyped(true);
                    setOpen(true);
                    setHighlight(-1);
                    setUnlocated(false);
                  }}
                  onFocus={() => typed && setOpen(true)}
                  onBlur={() => setOpen(false)}
                  onKeyDown={onKeyDown}
                />
              </div>
            </PopoverAnchor>
            <PopoverContent
              align="start"
              className="max-h-[min(50dvh,22rem)] w-(--radix-popover-trigger-width) overflow-y-auto p-1"
              // 초점은 입력 칸에 둔다(타자를 이어 치고 화살표로 고른다)
              onOpenAutoFocus={(event) => event.preventDefault()}
              onCloseAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={(event) => {
                if (input.current?.contains(event.target as Node))
                  event.preventDefault();
              }}
            >
              {searching ? (
                <Text as="p" variant="caption" tone="muted" className="p-3">
                  주소를 찾는 중이에요
                </Text>
              ) : search.isError ? (
                <Text as="p" variant="caption" tone="muted" className="p-3">
                  {searchProblem(search.error)}
                </Text>
              ) : items.length === 0 ? (
                <Text as="p" variant="caption" tone="muted" className="p-3">
                  찾는 주소가 없어요. 주소만 적어도 돼요
                </Text>
              ) : (
                <>
                  <ul
                    id={listId}
                    role="listbox"
                    aria-label="주소 검색 결과"
                    className="flex flex-col"
                  >
                    {items.map((item, index) => (
                      <li
                        key={`${item.address}-${index}`}
                        id={`${id}-option-${index}`}
                        role="option"
                        aria-selected={index === highlight}
                        // 입력 칸의 초점을 빼앗지 않고 고른다
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pick(item)}
                        onMouseMove={() => setHighlight(index)}
                        className="flex min-h-11 cursor-default flex-col justify-center rounded-[10px] px-3 py-2 aria-selected:bg-accent"
                      >
                        <Text
                          as="span"
                          variant="body"
                          weight={item.name ? 'semibold' : undefined}
                        >
                          {item.name ?? item.address}
                        </Text>
                        {item.name && (
                          <Text as="span" variant="caption">
                            {item.address}
                          </Text>
                        )}
                        {item.jibunAddress && (
                          <Text as="span" variant="micro" tone="muted">
                            {item.jibunAddress}
                          </Text>
                        )}
                      </li>
                    ))}
                  </ul>
                  {search.data?.source === 'OSM' && (
                    <Text
                      as="p"
                      variant="micro"
                      tone="muted"
                      className="px-3 pb-2 pt-1"
                    >
                      검색 © OpenStreetMap 기여자
                    </Text>
                  )}
                </>
              )}
            </PopoverContent>
          </Popover>
          <div role="status" className="sr-only">
            {status}
          </div>
          <FieldDescription>
            검색되지 않는 곳은 주소만 적어도 돼요. 저장하면 위치를 찾아 둘게요.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>장소 이름</FieldLabel>
          <Input
            id={`${id}-name`}
            value={value.name}
            maxLength={PLACE_NAME_MAX}
            placeholder={namePlaceholder}
            autoComplete="off"
            onChange={(event) => change({ name: event.target.value })}
          />
          <FieldDescription>
            건물 안의 위치(층, 호실, 홀 이름)는 이름에 적어요.
          </FieldDescription>
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-2">
        <PlaceMap
          height={220}
          label="장소 지도"
          lat={value.lat}
          lng={value.lng}
          onPick={pinAt}
        />
        <div className="flex items-center justify-between gap-2">
          <Text as="p" variant="caption" tone="muted">
            {value.lat === null
              ? unlocated
                ? '이 주소의 위치를 찾지 못했어요. 지도를 눌러 위치를 찍어 주세요'
                : '지도를 눌러 위치를 찍을 수 있어요'
              : '핀을 끌어 위치를 조금 옮길 수 있어요'}
          </Text>
          {value.lat !== null && (
            <Button
              type="button"
              variant="plain"
              size="sm"
              icon="close"
              onClick={() => {
                change({ lat: null, lng: null });
                setUnlocated(false);
              }}
            >
              핀 지우기
            </Button>
          )}
        </div>
      </div>
    </FieldSet>
  );
}
