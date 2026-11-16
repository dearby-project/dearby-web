'use client';

import Link from 'next/link';
import { Button } from '@dearby/design-system';
import { MY_CARDS_PATH } from '@/entities/card';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { MyQr } from '@/features/exchange-card';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { ProfileNeeded } from './ProfileNeeded';
import { QrPageSkeleton } from './skeletons';

/**
 * QR 탭(/qr, 로그인해야 열린다. 계약 "QR 교환"의 "QR 탭", 흐름은 docs/flows/cards.md): 내 QR이 바로 나오고 오른쪽 위 "내 명함"으로 명함을 관리한다.
 * 코드는 이 화면이 보이는 동안에만 만든다(다른 탭으로 가면 아직 쓰지 않은 코드를 못 쓰게 한다, MyQr). 웹은 카메라로 찍지 않는다.
 * 프로필이 아직 없으면 명함도 없어 프로필 만들기로 보낸다(내 프로필과 같다). 불러오는 동안은 QR 자리 스켈레톤
 */
export function QrPage() {
  const { data: profile, error, refetch } = useMyProfile();
  return (
    <AppShell
      active="qr"
      title="QR"
      actions={
        profile && (
          <Button asChild variant="outline" size="sm" icon="card">
            <Link
              href={MY_CARDS_PATH}
              onNavigate={() => startNavigation(MY_CARDS_PATH)}
            >
              내 명함
            </Link>
          </Button>
        )
      }
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <div className="pt-2">
            <MyQr name={profile.name} handle={profile.handle} />
          </div>
        ) : isProfileMissing(error) ? (
          <ProfileNeeded />
        ) : error ? (
          <LoadError
            message="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <QrPageSkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}
