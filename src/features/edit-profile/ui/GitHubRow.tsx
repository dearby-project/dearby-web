'use client';

import { useState } from 'react';
import { Button, Sheet, Text } from '@dearby/design-system';
import { useChangeGitHub, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { AdaptiveSheetContent } from '@/shared/ui';
import { canConnectGitHub, startGitHubConnect } from '../model/github';
import { PublicSwitch, Row } from './rows';

/**
 * 소셜 링크 묶음의 GitHub 줄. 연결하지 않았으면 연결 버튼(GitHub 화면을 다녀와 이 화면으로 돌아온다),
 * 연결했으면 사용자 이름·공개 스위치·끊기. 셋 다 바로 저장되고 완료와 따로다. 연결할 수 없으면(Client ID 없음, 서버 503) 줄을 숨긴다.
 * GitHub로 떠나면 저장하지 않은 입력이 사라지므로, 그런 입력(unsaved)이 있을 때만 앱 시트로 한 번 묻는다(#19).
 */
export function GitHubRow({
  github,
  unsaved,
}: {
  github: MyProfile['socialLinks'][number] | undefined;
  unsaved: boolean;
}) {
  const change = useChangeGitHub();
  const [confirming, setConfirming] = useState(false);
  if (!github && !canConnectGitHub()) return null;

  return (
    <>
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
              onClick={() =>
                unsaved ? setConfirming(true) : void startGitHubConnect()
              }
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
      <Sheet open={confirming} onOpenChange={setConfirming}>
        <AdaptiveSheetContent title="GitHub 연결">
          <div className="flex flex-col gap-4 pt-2">
            <Text variant="body">저장하지 않은 내용이 사라져요</Text>
            <Button
              type="button"
              size="lg"
              block
              onClick={() => void startGitHubConnect()}
            >
              저장하지 않고 연결
            </Button>
          </div>
        </AdaptiveSheetContent>
      </Sheet>
    </>
  );
}
