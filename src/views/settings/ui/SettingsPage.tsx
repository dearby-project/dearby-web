'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Avatar,
  Icon,
  ItemGroup,
  ListGroup,
  ListRow,
  Svg,
  Text,
} from '@dearby/design-system';
import { BLOCKS_PATH } from '@/entities/block';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { signOut } from '@/entities/session';
import { openCreateProfile } from '@/features/create-profile';
import { openInquiry } from '@/features/inquiry';
import { THEME_MODE_LABEL, useThemeMode } from '@/features/theme-mode';
import { startNavigation } from '@/shared/lib';
import {
  BLOCK_ICON,
  ConfirmDialog,
  LoadError,
  LoadingRegion,
  MoonIcon,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { ProfileCardSkeleton } from './skeletons';

/** 다른 화면으로 가는 줄의 꺾쇠 */
const chevron = <Icon name="chevronRight" className="size-4" />;

// 바닥 줄 링크(페이지는 웹 #40)
const POLICIES = [
  { href: '/terms', label: '이용약관' },
  { href: '/privacy', label: '개인정보 처리방침' },
  { href: '/licenses', label: '오픈소스 라이선스' },
];

/**
 * 설정(시안 ㉗-h, 로그인해야 열린다): 사진·이름 카드(프로필 수정) → 계정 설정 · 소속 · 팔로우한 곳 · 차단한 사람 → 환경설정(알림·캘린더 구독·화면 모드) → 리소스(지원팀 문의하기: 문의 시트)
 * → 로그아웃(확인 대화상자) → 바닥 줄 버전과 약관 링크. 권한·스토어 리뷰는 앱 기능이라 웹에 두지 않는다(#39).
 * version은 package.json의 버전과 배포 커밋(있을 때, 서버에서 넘긴다)이다
 */
export function SettingsPage({ version }: { version: string }) {
  const mode = useThemeMode((state) => state.mode);
  return (
    <AppShell active="profile" title="설정">
      <div className="flex flex-col pt-2">
        <ProfileCard />
        <ListGroup className="mt-5">
          <ListRow asChild icon="profile" title="계정 설정" trailing={chevron}>
            <Link
              href="/settings/account"
              onNavigate={() => startNavigation('/settings/account')}
            />
          </ListRow>
          {/* 소속(서버 #264): 기관 메일 인증 · 동아리 · 동아리 등록 요청 */}
          <ListRow asChild icon="group" title="소속" trailing={chevron}>
            <Link
              href="/settings/affiliations"
              onNavigate={() => startNavigation('/settings/affiliations')}
            />
          </ListRow>
          {/* 팔로우한 곳(서버 #285): 조직 · 시리즈 목록과 팔로우 취소 */}
          <ListRow
            asChild
            icon="addCircle"
            title="팔로우한 곳"
            trailing={chevron}
          >
            <Link
              href="/settings/follows"
              onNavigate={() => startNavigation('/settings/follows')}
            />
          </ListRow>
          {/* 차단한 사람(서버 #273): 목록과 풀기 */}
          <ListRow
            asChild
            media={
              <Svg
                src={BLOCK_ICON}
                className="size-[22px] text-accent-foreground"
              />
            }
            title="차단한 사람"
            trailing={chevron}
          >
            <Link
              href={BLOCKS_PATH}
              onNavigate={() => startNavigation(BLOCKS_PATH)}
            />
          </ListRow>
        </ListGroup>
        <ListGroup title="환경설정">
          <ListRow asChild icon="bell" title="알림" trailing={chevron}>
            <Link
              href="/settings/notifications"
              onNavigate={() => startNavigation('/settings/notifications')}
            />
          </ListRow>
          <ListRow
            asChild
            icon="calendarAdd"
            title="캘린더 구독"
            trailing={chevron}
          >
            <Link
              href="/settings/calendar"
              onNavigate={() => startNavigation('/settings/calendar')}
            />
          </ListRow>
          <ListRow
            asChild
            media={<MoonIcon className="size-[22px] text-accent-foreground" />}
            title="화면 모드"
            trailing={
              <>
                {THEME_MODE_LABEL[mode]}
                {chevron}
              </>
            }
          >
            <Link
              href="/settings/theme"
              onNavigate={() => startNavigation('/settings/theme')}
            />
          </ListRow>
        </ListGroup>
        <ListGroup title="리소스">
          <ListRow
            icon="chat"
            title="지원팀 문의하기"
            trailing={chevron}
            onClick={() => openInquiry()}
          />
        </ListGroup>
        <SignOutRow />
        <footer className="mt-5 flex flex-col items-center gap-1.5">
          <Text variant="caption" tone="muted">
            Dearby {version}
          </Text>
          <Text variant="caption" tone="muted">
            {POLICIES.map(({ href, label }, i) => (
              <span key={href}>
                {i > 0 && ' · '}
                <Link href={href} className="underline underline-offset-2">
                  {label}
                </Link>
              </span>
            ))}
          </Text>
        </footer>
      </div>
    </AppShell>
  );
}

/** 사진·이름 카드(시안 .scard): 누르면 프로필 수정. 프로필이 아직 없으면 만들기 줄 */
function ProfileCard() {
  const { data: profile, error, refetch } = useMyProfile();
  return (
    <LoadingRegion loading={!profile && !error}>
      {profile ? (
        <ItemGroup>
          {/* 시안 .scard는 여백·간격 14에 이름이 rowTitle이다. 링크 이름이 "이름 프로필 수정"으로 읽히게 첫 글자 원은 화면 읽기에서 뺀다 */}
          <ListRow
            asChild
            media={
              <Avatar
                aria-hidden
                size="md"
                src={profile.imageUrl ?? undefined}
                fallback={Array.from(profile.name)[0] ?? ''}
                className="size-14 text-[22px]"
              />
            }
            title={<Text variant="rowTitle">{profile.name}</Text>}
            subtitle="프로필 수정"
            trailing={chevron}
            className="gap-3.5 p-3.5"
          >
            <Link
              href="/profile/edit"
              onNavigate={() => startNavigation('/profile/edit')}
            />
          </ListRow>
        </ItemGroup>
      ) : isProfileMissing(error) ? (
        <ItemGroup>
          <ListRow
            add
            icon="addCircle"
            title="프로필 만들기"
            trailing={chevron}
            onClick={openCreateProfile}
          />
        </ItemGroup>
      ) : error ? (
        <LoadError
          message="프로필을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <ProfileCardSkeleton />
      )}
    </LoadingRegion>
  );
}

/**
 * 로그아웃 줄(시안 .prow.out)과 확인 대화상자. 확인하면 홈으로 옮기고, 이 화면이 사라질 때 로그아웃한다.
 * 먼저 로그아웃하면 로그인해야 하는 이 화면의 로그인 막기(SignInGate)가 로그인 시트를 띄우기 때문이다
 */
function SignOutRow() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (leaving) return () => void signOut();
  }, [leaving]);

  return (
    <>
      <ListGroup className="mt-5">
        <ListRow
          title="로그아웃"
          onClick={() => setConfirming(true)}
          className="justify-center"
        >
          <ListRow.Title />
        </ListRow>
      </ListGroup>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="로그아웃"
        message="이 브라우저에서 로그아웃해요"
        action="로그아웃"
        variant="default"
        pending={leaving}
        onConfirm={() => {
          setLeaving(true);
          router.replace('/');
        }}
      />
    </>
  );
}
