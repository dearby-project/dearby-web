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
import { contactPath, QR_PATH } from '@/entities/card';
import { useSession } from '@/entities/session';
import { openCreateProfile } from '@/features/create-profile';
import { ReceiveCard, useScannedCode } from '@/features/exchange-card';
import { startNavigation, useDelayed } from '@/shared/lib';
import { LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const CARDS_HREF = QR_PATH;
// 이만큼 기다려도 준비되지 않으면 안내를 더한다
const SLOW_MS = 6_000;

/**
 * 명함 받기(/x#코드, 계약 "QR 교환"): 상대의 QR을 기기 카메라로 찍어 들어오는 화면. 코드는 주소의 조각에 있어 서버로 가지 않고,
 * 읽자마자 주소에서 지운다(features/exchange-card). 웹에서 카메라로 찍는 기능은 없다.
 * - 로그인했으면 코드를 읽자마자 QR을 띄운 사람의 명함을 받는다(고르거나 확인하는 단계가 없다). 되면 받은 명함 화면으로 간다.
 *   내 명함은 저절로 건네지지 않고, 받은 명함 화면의 "나도 명함 주기"로 건넨다
 * - 로그인하지 않았으면 가입 없이 게스트로 받는다(이 브라우저에 게스트 세션이 생긴다). 되면 게스트의 받은 명함 화면(/guest/cards/{id})으로 간다
 * - 코드 없이 열었으면 안내만 한다
 * - 어떤 경우에도 빈 화면으로 두지 않는다: 기다리는 동안 "명함을 받을 준비를 하고 있어요", 오래 걸리면 새로 고침 안내, 그리다 오류가 나면 app/x/error.tsx
 */
export function ExchangePage() {
  const router = useRouter();
  const status = useSession((state) => state.status);
  const code = useScannedCode();
  const waiting = code === undefined || (code !== null && status === 'loading');
  // 로그인 상태를 되찾는 데 오래 걸리면(연결이 느리거나 멈춤) 기다리기만 하지 않고 무엇을 할지 알린다
  const slow = useDelayed(waiting, SLOW_MS);
  return (
    <AppShell title="명함 받기">
      <LoadingRegion loading={waiting}>
        {waiting ? (
          <div className="flex flex-col gap-4 pt-2">
            {/* 스켈레톤만 두면 빈 화면처럼 보여 무엇을 하는 중인지 글로 적는다 */}
            <Text as="p" variant="body">
              명함을 받을 준비를 하고 있어요
            </Text>
            <ListGroup>
              <CardRowSkeleton />
            </ListGroup>
            {slow && (
              <div className="flex flex-col items-start gap-3">
                <Text as="p" variant="body" role="alert">
                  로그인 상태를 확인하는 데 시간이 걸리고 있어요. QR은 1분
                  동안만 쓸 수 있으니, 계속 이 화면이면 새로 고친 뒤 상대의 QR을
                  다시 찍어 주세요
                </Text>
                <Button
                  type="button"
                  variant="mint"
                  size="sm"
                  onClick={() => window.location.reload()}
                >
                  새로 고침
                </Button>
              </div>
            )}
          </div>
        ) : code === null ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">
              상대의 QR을 찍으면 이 화면에서 명함을 받아요. 지금은 찍은 QR이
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
        ) : (
          // 로그인했으면 회원으로, 아니면 가입 없이 게스트로 받는다
          <ReceiveCard
            code={code}
            guest={status === 'signedOut'}
            onCreateProfile={openCreateProfile}
            onDone={(card) => {
              toast(`${card.profile.name}님의 명함을 받았어요`);
              router.replace(
                status === 'signedOut'
                  ? `/guest/cards/${card.id}`
                  : contactPath(card.id),
              );
            }}
          />
        )}
      </LoadingRegion>
    </AppShell>
  );
}
