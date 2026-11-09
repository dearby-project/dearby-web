'use client';

import { useState } from 'react';
import { Button, Text } from '@dearby/design-system';
import { useChangeGitHub, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { canConnectGitHub, startGitHubConnect } from '../model/github';
import { PublicSwitch, Row } from './rows';

/**
 * 소셜 링크 묶음의 GitHub 줄. 연결하지 않았으면 연결 버튼(GitHub 화면을 다녀와 이 화면으로 돌아온다),
 * 연결했으면 사용자 이름·공개 스위치·끊기. 셋 다 바로 저장되고 완료와 따로다. 연결할 수 없으면(Client ID 없음, 서버 503) 줄을 숨긴다.
 */
export function GitHubRow({
  github,
}: {
  github: MyProfile['socialLinks'][number] | undefined;
}) {
  const change = useChangeGitHub();
  const [leaving, setLeaving] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  if (!github && !canConnectGitHub()) return null;

  // 떠나지 못하면(안전하지 않은 주소라 crypto.subtle이 없을 때 등) 안내한다
  const connect = async () => {
    setLeaving(true);
    setStartError(null);
    try {
      await startGitHubConnect();
    } catch {
      setLeaving(false);
      setStartError('연결하지 못했어요. 다시 시도해 주세요');
    }
  };

  const message =
    startError ??
    (change.error &&
      errorMessage(change.error, '바꾸지 못했어요. 다시 시도해 주세요'));

  return (
    <Row
      end={
        github ? (
          <>
            <PublicSwitch
              label="GitHub"
              checked={github.public}
              onChange={(checked) => change.mutate(checked)}
              disabled={change.isPending}
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
            >
              끊기
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="mint"
            size="sm"
            disabled={leaving}
            onClick={() => void connect()}
          >
            연결
          </Button>
        )
      }
    >
      <Text variant="caption" tone="muted">
        GitHub
      </Text>
      {github && (
        <Text variant="bodyLarge" truncate>
          <Text variant="bodyLarge" tone="muted">
            github.com/
          </Text>
          {github.username}
        </Text>
      )}
      {message && (
        <Text variant="caption" tone="destructive" role="alert">
          {message}
        </Text>
      )}
    </Row>
  );
}
