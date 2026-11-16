'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  CardRowSkeleton,
  ListGroup,
  Text,
  toast,
} from '@dearby/design-system';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { openCreateProfile } from '@/features/create-profile';
import { RedeemCard, useScannedCode } from '@/features/exchange-card';
import { startNavigation } from '@/shared/lib';
import { LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const CARDS_HREF = '/cards/mine';

/**
 * 명함 교환(/x#코드, 계약 "QR 교환"): 상대의 QR을 기기 카메라로 찍어 들어오는 화면. 코드는 주소의 조각에 있어 서버로 가지 않고,
 * 읽자마자 주소에서 지운다(features/exchange-card). 웹에서 카메라로 찍는 기능은 없다.
 * - 로그인했으면 건넬 명함이 골라진 채로 나오고 "교환" 한 번으로 끝난다. 되면 받은 명함 화면으로 간다
 * - 로그인하지 않았으면 가입 · 로그인 안내(받으려면 회원이어야 한다). 로그인하면 이 화면에 그대로 남아 이어서 교환한다(코드는 1분만 쓸 수 있다)
 * - 코드 없이 열었으면 안내만 한다
 */
export function ExchangePage() {
  const router = useRouter();
  const status = useSession((state) => state.status);
  const code = useScannedCode();
  const waiting = code === undefined || (code !== null && status === 'loading');
  return (
    <AppShell title="명함 교환">
      <LoadingRegion loading={waiting}>
        {waiting ? (
          <div className="pt-2">
            <ListGroup>
              <CardRowSkeleton />
            </ListGroup>
          </div>
        ) : code === null ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">
              상대의 QR을 찍으면 이 화면에서 명함을 교환해요. 지금은 찍은 QR이
              없어요
            </Text>
            <Button asChild variant="mint" size="sm">
              <Link
                href={CARDS_HREF}
                onNavigate={() => startNavigation(CARDS_HREF)}
              >
                내 QR 보기
              </Link>
            </Button>
          </div>
        ) : status === 'signedOut' ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">
              명함을 받으려면 Dearby 회원이어야 해요. 로그인하거나 가입한 뒤
              교환해 주세요
            </Text>
            <Text variant="caption" tone="muted">
              QR은 1분 동안만 쓸 수 있어요. 시간이 지났으면 상대의 QR을 다시
              찍어 주세요
            </Text>
            <Button onClick={() => openLogin()}>로그인</Button>
          </div>
        ) : (
          <RedeemCard
            code={code}
            onCreateProfile={openCreateProfile}
            onDone={(card) => {
              toast(`${card.profile.name}님과 명함을 교환했어요`);
              router.replace(`/cards/received/${card.id}`);
            }}
          />
        )}
      </LoadingRegion>
    </AppShell>
  );
}
