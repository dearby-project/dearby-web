'use client';

import {
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@dearby/design-system';

/** 고르기 보기 맨 위 검색 칸(시안: 둥근 테두리 + 돋보기, 초점이 오면 청록 링). 열리면 바로 입력한다 */
export function PickerSearch({
  label,
  placeholder,
  value,
  onChange,
  maxLength,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}) {
  return (
    <InputGroup variant="filled">
      <InputGroupAddon>
        <Icon name="search" />
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        inputMode="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={maxLength}
        autoComplete="off"
        autoFocus
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
}
