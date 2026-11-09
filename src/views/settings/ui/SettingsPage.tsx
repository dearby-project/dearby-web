'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Avatar,
  Icon,
  Item,
  ItemGroup,
  ItemTitle,
  ListGroup,
  Skeleton,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { signOut } from '@/entities/session';
import { openCreateProfile } from '@/features/create-profile';
import { THEME_MODE_LABEL, useThemeMode } from '@/features/theme-mode';
import { ConfirmSheet, LoadError, LoadingRegion, MoonIcon } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { SettingsRow } from './rows';

/** 지원팀 문의 받는 주소(시안 ㉗-h 2026-11-05 결정) */
const SUPPORT_EMAIL = 'fixabley@naver.com';

// 바닥 줄 링크(페이지는 웹 #40)
const POLICIES = [
  { href: '/terms', label: '이용약관' },
  { href: '/privacy', label: '개인정보 처리방침' },
  { href: '/licenses', label: '오픈소스 라이선스' },
];

/**
 * 설정(시안 ㉗-h, 로그인해야 열린다): 사진·이름 카드(프로필 수정) → 계정 설정 → 환경설정(알림·화면 모드) → 리소스(지원팀 문의하기)
 * → 로그아웃(확인 시트) → 바닥 줄 버전과 약관 링크. 권한·스토어 리뷰는 앱 기능이라 웹에 두지 않는다(#39).
 * version은 package.json의 버전이다(서버에서 넘긴다)
 */
export function SettingsPage({ version }: { version: string }) {
  const mode = useThemeMode((state) => state.mode);
  return (
    <AppShell active="profile" title="설정">
      <div className="flex flex-col pt-2">
        <ProfileCard />
        <ListGroup className="mt-5">
          <SettingsRow
            icon={<Icon name="profile" />}
            title="계정 설정"
            href="/settings/account"
          />
        </ListGroup>
        <ListGroup title="환경설정">
          <SettingsRow
            icon={<Icon name="bell" />}
            title="알림"
            href="/settings/notifications"
          />
          <SettingsRow
            icon={<MoonIcon />}
            title="화면 모드"
            value={THEME_MODE_LABEL[mode]}
            href="/settings/theme"
          />
        </ListGroup>
        <ListGroup title="리소스">
          <SettingsRow
            icon={<Icon name="chat" />}
            title="지원팀 문의하기"
            href={`mailto:${SUPPORT_EMAIL}`}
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
          <Item className="p-0">
            <Link
              href="/profile/edit"
              className="flex w-full min-w-0 items-center gap-3.5 p-3.5 outline-none focus-visible:bg-accent/60"
            >
              {/* 링크 이름이 "이름 프로필 수정"으로 읽히게 첫 글자 원은 화면 읽기에서 뺀다 */}
              <Avatar
                aria-hidden
                size="md"
                fallback={Array.from(profile.name)[0] ?? ''}
                className="size-14 text-[22px]"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <Text variant="rowTitle" truncate>
                  {profile.name}
                </Text>
                <Text variant="caption" tone="muted">
                  프로필 수정
                </Text>
              </span>
              <Icon
                name="chevronRight"
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
          </Item>
        </ItemGroup>
      ) : isProfileMissing(error) ? (
        <ItemGroup>
          <SettingsRow
            add
            icon={<Icon name="addCircle" />}
            title="프로필 만들기"
            onClick={openCreateProfile}
          />
        </ItemGroup>
      ) : error ? (
        <LoadError
          message="프로필을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <div
          aria-hidden
          className="flex items-center gap-3.5 rounded-md bg-muted p-3.5"
        >
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="flex flex-col gap-1">
            <TextSkeleton variant="rowTitle" className="w-24" />
            <TextSkeleton variant="caption" className="w-16" />
          </div>
        </div>
      )}
    </LoadingRegion>
  );
}

/**
 * 로그아웃 줄(시안 .prow.out)과 확인 시트. 확인하면 홈으로 옮기고, 이 화면이 사라질 때 로그아웃한다.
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
      <ItemGroup className="mt-5">
        <Item className="p-0">
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex min-h-11 w-full items-center justify-center px-4 py-2 outline-none focus-visible:bg-accent/60"
          >
            <ItemTitle>로그아웃</ItemTitle>
          </button>
        </Item>
      </ItemGroup>
      <ConfirmSheet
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
