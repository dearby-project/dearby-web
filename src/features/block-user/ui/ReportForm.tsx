'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  RadioGroup,
  RadioGroupItem,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  REPORT_DETAIL_MAX,
  useReportProfile,
  type ReportReason,
} from '@/entities/block';
import { ApiError, errorMessage } from '@/shared/api';

/** 사유 고르기(서버 순서). 기타는 내용이 꼭 있어야 한다 */
const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'IMPERSONATION', label: '나나 다른 사람을 사칭해요' },
  { value: 'SPAM', label: '스팸이나 광고예요' },
  { value: 'INAPPROPRIATE', label: '부적절한 내용이 있어요' },
  { value: 'OTHER', label: '기타' },
];

function reportMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'REPORT_ALREADY_PENDING')
      return '이미 신고한 사람이에요. 운영팀이 살펴보고 있어요';
    if (error.code === 'PROFILE_NOT_FOUND')
      return '프로필을 찾을 수 없어요. 핸들이 바뀌었거나 탈퇴한 사람이에요';
  }
  return errorMessage(error, '신고하지 못했어요. 다시 시도해 주세요');
}

/**
 * 프로필 신고 폼(POST /v1/reports/profiles): 사유 하나와 자세한 내용(선택, 기타면 필수, 500자).
 * 보내는 동안 다시 누를 수 없고, 실패하면 폼 아래 안내와 함께 입력이 남는다
 */
export function ReportForm({
  handle,
  onBusyChange,
  onSent,
}: {
  handle: string;
  onBusyChange: (busy: boolean) => void;
  onSent: () => void;
}) {
  const report = useReportProfile();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState('');
  const needsDetail = reason === 'OTHER';
  const ready = reason !== null && (!needsDetail || detail.trim() !== '');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready || report.isPending) return;
    onBusyChange(true);
    report.mutate(
      { handle, reason, detail: detail.trim() || null },
      {
        onSuccess: onSent,
        onSettled: () => onBusyChange(false),
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <Text as="p" variant="body" tone="muted">
        @{handle} 님을 신고하는 까닭을 골라 주세요. 운영팀이 살펴봐요
      </Text>
      <RadioGroup
        aria-label="신고 사유"
        value={reason ?? ''}
        onValueChange={(value) => setReason(value as ReportReason)}
        className="grid gap-0 overflow-hidden rounded-md border border-border [&>label+label]:border-t [&>label+label]:border-border"
      >
        {REASONS.map((item) => (
          <label
            key={item.value}
            className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 transition-colors has-[:focus-visible]:bg-accent/60"
          >
            <Text as="span" variant="bodyLarge" className="min-w-0 flex-1">
              {item.label}
            </Text>
            <RadioGroupItem value={item.value} />
          </label>
        ))}
      </RadioGroup>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="report-detail">
            {needsDetail ? '자세한 내용' : '자세한 내용(선택)'}
          </FieldLabel>
          <Textarea
            id="report-detail"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            maxLength={REPORT_DETAIL_MAX}
            rows={4}
            placeholder="어떤 일이 있었는지 적어 주세요"
            aria-required={needsDetail || undefined}
          />
        </Field>
      </FieldGroup>
      {report.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {reportMessage(report.error)}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!ready || report.isPending}
      >
        신고하기
      </Button>
    </form>
  );
}
