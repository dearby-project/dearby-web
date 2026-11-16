'use client';

import { useEffect } from 'react';
import {
  Button,
  CardRowSkeleton,
  ListGroup,
  Text,
} from '@dearby/design-system';
import {
  useReceiveCard,
  useReceiveCardAsGuest,
  type GuestReceivedCard,
} from '@/entities/card';
import { isUserBlocked, USER_BLOCKED_MESSAGE } from '@/entities/block';
import { isProfileMissing } from '@/entities/profile';
import { ApiError } from '@/shared/api';
import { LoadingRegion } from '@/shared/ui';
import { forgetScannedCode } from '../model/scanned-code';

/** 받지 못한 까닭의 안내. 못 쓰는 코드는 서버가 까닭을 가르지 않는다(모름 · 씀 · 지남 · 꺼짐) */
function failure(error: unknown) {
  if (!(error instanceof ApiError))
    return '명함을 받지 못했어요. 연결을 확인하고 다시 시도해 주세요';
  if (error.code === 'CARD_EXCHANGE_CODE_INVALID')
    return '쓸 수 없는 QR이에요. 1분이 지났거나 이미 쓴 코드예요. 상대의 QR을 다시 찍어 주세요';
  // 내가 차단한 사람의 QR(409 USER_BLOCKED). 나를 차단한 사람의 코드는 서버가 못 쓰는 코드(400)로 준다
  if (isUserBlocked(error)) return USER_BLOCKED_MESSAGE;
  if (error.code === 'CARD_EXCHANGE_SELF')
    return '내 QR이에요. 상대의 QR을 찍어 주세요';
  if (error.status === 429)
    return '너무 여러 번 시도했어요. 잠시 뒤에 다시 찍어 주세요';
  return '명함을 받지 못했어요. 다시 시도해 주세요';
}

/** 다시 보내도 되는 실패인지(코드가 쓰이지 않은 채 남는 경우: 연결 실패 · 서버 오류) */
const retriable = (error: unknown) =>
  !(error instanceof ApiError) || error.status >= 500;

// 이미 보낸 코드. 코드는 한 번만 쓸 수 있어, 개발 모드에서 효과가 두 번 돌아도 한 번만 보낸다
let sent: string | null = null;

/**
 * QR을 찍은 쪽의 받기(계약 "QR 교환": 찍으면 QR을 띄운 사람의 명함을 받는다. 내 명함은 저절로 건네지지 않는다).
 * 코드를 읽자마자 본문으로 보낸다(POST /v1/card-exchanges {code}). 고르거나 확인하는 단계가 없다. 되면 받은 명함을 onDone으로 넘긴다
 * (받은 명함의 페이지에서 "나도 명함 주기"로 내 명함을 건넨다). 로그인하지 않았으면 가입 없이 게스트로 받는다(계약 "회원이 아닌 사람도 웹에서 받을 수 있습니다").
 * 프로필이 없으면 만들기로 보낸다: 코드는 쓰이지 않은 채 남아 만든 뒤 "명함 받기"로 같은 코드를 다시 보낸다(60초가 지나면 다시 찍어야 한다)
 */
export function ReceiveCard({
  code,
  guest,
  onDone,
  onCreateProfile,
}: {
  code: string;
  /** 로그인하지 않은 사람이면 게스트로 받는다(POST /v1/guest/card-exchanges, 이 브라우저에 게스트 세션이 생긴다) */
  guest: boolean;
  /** 회원이 받았으면 받은 명함, 게스트가 받았으면 게스트의 받은 명함(메모 · 건넨 내 명함이 없다) */
  onDone: (card: GuestReceivedCard) => void;
  onCreateProfile: () => void;
}) {
  const member = useReceiveCard();
  const visitor = useReceiveCardAsGuest();
  const receive = guest ? visitor : member;
  const send = () =>
    receive.mutate(code, {
      onSuccess: (card) => {
        forgetScannedCode();
        onDone(card);
      },
    });

  useEffect(() => {
    if (sent === code) return;
    sent = code;
    send();
    // 코드마다 한 번만 보낸다(다시 보내기는 아래 단추가 한다)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 화면이 뜰 때 그 코드로 한 번만 보낸다
  }, [code]);

  if (isProfileMissing(receive.error))
    return (
      <div className="flex flex-col items-start gap-3 py-6">
        <Text variant="body">
          명함을 받으려면 프로필이 있어야 해요. QR은 1분 동안만 쓸 수 있어
          시간이 지나면 다시 찍어 주세요
        </Text>
        <div className="flex gap-2">
          <Button variant="mint" size="sm" onClick={onCreateProfile}>
            프로필 만들기
          </Button>
          <Button variant="outline" size="sm" onClick={send}>
            명함 받기
          </Button>
        </div>
      </div>
    );
  if (receive.isError)
    return (
      <div className="flex flex-col items-start gap-3 py-6">
        <Text as="p" variant="body" role="alert">
          {failure(receive.error)}
        </Text>
        {retriable(receive.error) && (
          <Button variant="mint" size="sm" onClick={send}>
            다시 시도
          </Button>
        )}
      </div>
    );
  return (
    <LoadingRegion loading className="flex flex-col gap-4 pt-2">
      <Text as="p" variant="body">
        명함을 받고 있어요
      </Text>
      <ListGroup>
        <CardRowSkeleton />
      </ListGroup>
    </LoadingRegion>
  );
}
