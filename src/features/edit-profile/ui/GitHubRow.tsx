'use client';

import { Button, Text } from '@dearby/design-system';
import { useChangeGitHub, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { canConnect, GITHUB, startConnect } from '../model/connect';
import { ConnectButton } from './ConnectButton';
import { PublicSwitch, Row } from './rows';

/**
 * 소셜 링크 묶음의 GitHub 줄. 연결하지 않았으면 연결 버튼(GitHub 화면을 다녀와 이 화면으로 돌아온다),
 * 연결했으면 사용자 이름·공개 스위치·끊기. 셋 다 바로 저장되고 완료와 따로다. 연결할 수 없으면(Client ID 없음, 서버 503) 줄을 숨긴다.
 */
export function GitHubRow({
  github,
  unsaved,
}: {
  github: MyProfile['socialLinks'][number] | undefined;
  unsaved: boolean;
}) {
  const change = useChangeGitHub();
  if (!github && !canConnect(GITHUB)) return null;

  return (
    <Row
      end={
        github ? (
          <>
            {/* 스위치는 줄 맨 오른쪽(묶음 제목의 "공개" 아래, #58)이라 끊기는 그 왼쪽 */}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
            >
              끊기
            </Button>
            <PublicSwitch
              label="GitHub"
              checked={github.public}
              onChange={(checked) => change.mutate(checked)}
              disabled={change.isPending}
            />
          </>
        ) : (
          <ConnectButton
            name="GitHub"
            unsaved={unsaved}
            onConnect={() => startConnect(GITHUB)}
          />
        )
      }
    >
      <Text variant="caption" tone="muted">
        GitHub
      </Text>
      {github && (
        <Text variant="bodyLarge" block truncate>
          <Text variant="bodyLarge" tone="muted">
            github.com/
          </Text>
          {github.username}
        </Text>
      )}
      {change.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {errorMessage(change.error, '바꾸지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
    </Row>
  );
}
