'use client';

import { Text } from '@dearby/design-system';
import { useSetDiscordPublic, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { canConnect, DISCORD, startConnect } from '../model/connect';
import { ConnectButton } from './ConnectButton';
import { PublicSwitch, Row } from './rows';

/**
 * 소셜 링크 묶음의 디스코드 줄(GitHub 다음, #57). API에서는 연락처(contacts)다. 입력하지 않고 연결한 디스코드 계정의 사용자 이름을 보인다.
 * 연결했으면 이름·공개 스위치(바로 저장), 연결이 없거나 사용자 이름을 아직 받지 못했으면 연결 버튼(로그인 수단 연결과 같다).
 * 연결할 수 없으면(Client ID 없음, 서버 503) 줄을 숨긴다. 끊기는 로그인 수단 해제라 여기에 두지 않는다.
 */
export function DiscordRow({
  discord,
  unsaved,
}: {
  discord: MyProfile['contacts'][number] | undefined;
  unsaved: boolean;
}) {
  const setPublic = useSetDiscordPublic();
  if (!discord && !canConnect(DISCORD)) return null;

  return (
    <Row
      end={
        discord ? (
          <PublicSwitch
            label="디스코드"
            checked={discord.public}
            onChange={(checked) => setPublic.mutate(checked)}
            disabled={setPublic.isPending}
          />
        ) : (
          <ConnectButton
            name="디스코드"
            unsaved={unsaved}
            onConnect={() => startConnect(DISCORD)}
          />
        )
      }
    >
      <Text variant="caption" tone="muted">
        디스코드
      </Text>
      {discord && (
        <Text variant="bodyLarge" block truncate>
          {discord.value}
        </Text>
      )}
      {setPublic.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {errorMessage(setPublic.error, '바꾸지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
    </Row>
  );
}
