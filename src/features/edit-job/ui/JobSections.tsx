'use client';

import {
  FieldLegend,
  FieldSet,
  Icon,
  ItemGroup,
  ListRow,
  Switch,
  Text,
} from '@dearby/design-system';
import {
  EMPLOYMENT_STATUSES,
  type CurrentJob,
  type MyProfile,
} from '@/entities/profile';
import { ConfirmDialog, NativeSelect } from '@/shared/ui';
import { jobKey, MAX_CURRENT_JOBS } from '../model/jobs';
import { useJobPage } from '../model/use-job-page';
import { CurrentJobDialog } from './CurrentJobDialog';
import { DesiredJobsDialog } from './DesiredJobsDialog';

/** 현직업 줄 제목: 위쪽 조직 사슬은 옅은 글씨, 조직 이름은 굵게(시안) */
function CurrentJobTitle({ job }: { job: CurrentJob }) {
  const path = job.organization.ancestors
    .map((ancestor) => `${ancestor.name} › `)
    .join('');
  return (
    <>
      {path && (
        <span className="font-normal text-muted-foreground">{path}</span>
      )}
      <span className="font-semibold">{job.organization.name}</span>
    </>
  );
}

/**
 * 직업 화면 본문(시안 웹 "직업"): 지금 상태(값 줄 + 선택, 바로 저장) · 그 아래 "구직 중" 스위치(지금 상태와 따로 켠다, 바로 저장) · 현직업(조직 줄 + 아래 `직무 · 직급`, 누르면 대화상자) · "현직업 추가" 줄(5개 전까지) ·
 * 희망 직무(이름 + 아래 직군, 누르는 곳 없음) · "희망 직무 추가"(고른 것이 체크된 고르기 대화상자) · 직업이 하나라도 있으면 "공개" 스위치(셋을 jobPublic 하나로 함께 공개).
 * 무직이면 현직업 묶음을 숨긴다. 바꿀 때마다 바로 저장된다. 상태와 동작은 model/use-job-page.ts에 있다
 */
export function JobSections({ profile }: { profile: MyProfile }) {
  const page = useJobPage(profile);
  const { currentJobs, desiredJobs, employmentStatus } = profile;
  const unemployed = employmentStatus === 'UNEMPLOYED';
  const { dialog } = page;
  // 무직 확인 대화상자가 열려 있는 동안의 상태 오류는 그 대화상자가 보인다
  const error =
    (!page.confirming && page.statusError) ||
    page.seekingError ||
    page.publicError;
  const dialogJob =
    dialog.kind === 'current'
      ? currentJobs.find((job) => jobKey(job) === dialog.key)
      : undefined;
  return (
    <div className="flex flex-col gap-6 pt-2">
      <ItemGroup>
        <ListRow
          title="지금 상태"
          trailing={
            <NativeSelect
              aria-label="지금 상태"
              value={page.statusValue}
              disabled={page.statusPending}
              onChange={(event) => page.chooseStatus(event.target.value)}
            >
              <option value="">선택 안 함</option>
              {EMPLOYMENT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </NativeSelect>
          }
        />
        <ListRow
          title="구직 중"
          trailing={
            <Switch
              checked={page.seekingChecked}
              onCheckedChange={page.setSeeking}
              disabled={page.seekingPending}
              aria-label="구직 중"
            />
          }
        />
      </ItemGroup>
      {!unemployed && (
        <FieldSet className="min-w-0">
          <FieldLegend>현직업</FieldLegend>
          <ItemGroup>
            {currentJobs.map((job) => (
              <ListRow
                key={jobKey(job)}
                title={<CurrentJobTitle job={job} />}
                subtitle={
                  [job.job?.name, job.rank?.name].filter(Boolean).join(' · ') ||
                  undefined
                }
                trailing={
                  <Icon
                    name="chevronRight"
                    className="size-4 text-muted-foreground"
                  />
                }
                onClick={() => page.openCurrent(jobKey(job))}
              />
            ))}
            {currentJobs.length < MAX_CURRENT_JOBS && (
              <ListRow
                add
                icon="addCircle"
                title="현직업 추가"
                trailing={<Icon name="chevronRight" className="size-4" />}
                onClick={() => page.openCurrent(null)}
              />
            )}
          </ItemGroup>
        </FieldSet>
      )}
      <FieldSet className="min-w-0">
        <FieldLegend>희망 직무</FieldLegend>
        <ItemGroup>
          {desiredJobs.map((job) => (
            <ListRow
              key={job.id}
              title={<span className="font-semibold">{job.name}</span>}
              subtitle={
                job.ancestors.map((ancestor) => ancestor.name).join(' › ') ||
                undefined
              }
            />
          ))}
          <ListRow
            add
            icon="addCircle"
            title="희망 직무 추가"
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={page.openDesired}
          />
        </ItemGroup>
      </FieldSet>
      {page.showPublic && (
        <ItemGroup>
          <ListRow
            title="공개"
            trailing={
              <Switch
                checked={page.publicChecked}
                onCheckedChange={page.setPublic}
                disabled={page.publicPending}
                aria-label="공개"
              />
            }
          />
        </ItemGroup>
      )}
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      {dialog.kind === 'current' ? (
        <CurrentJobDialog
          key={dialog.n}
          open={page.dialogOpen}
          onOpenChange={page.setDialogOpen}
          saved={dialogJob}
        />
      ) : (
        <DesiredJobsDialog
          key={dialog.n}
          open={page.dialogOpen}
          onOpenChange={page.setDialogOpen}
          profile={profile}
        />
      )}
      <ConfirmDialog
        open={page.confirming}
        onOpenChange={page.setConfirming}
        title="무직으로 바꾸기"
        message={`무직으로 바꾸면 현직업 ${currentJobs.length}개가 함께 지워져요`}
        action="바꾸기"
        variant="destructive-fill"
        pending={page.statusPending}
        error={page.confirming ? page.statusError : undefined}
        onConfirm={page.confirmUnemployed}
      />
    </div>
  );
}
