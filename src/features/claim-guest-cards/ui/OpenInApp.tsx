'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Text, toast } from '@dearby/design-system';
import { createGuestClaimCode, isGuestSessionMissing } from '@/entities/card';
import { ApiError } from '@/shared/api';
import { appClaimUrl, platformOf, type Platform } from '../lib/app-url';

// 앱 주소로 옮긴 뒤 이만큼 지나도 페이지가 그대로 보이면(가려지거나 떠나지 않았으면) 앱이 열리지 않은 것으로 본다
const OPEN_WAIT_MS = 1_800;

const subscribe = () => () => {};
const platformSnapshot = () => platformOf(navigator);

type Step =
  | { kind: 'idle' }
  | { kind: 'preparing' }
  | { kind: 'ready'; code: string; expiresAt: number }
  | { kind: 'opening'; code: string; expiresAt: number }
  | { kind: 'failed'; code: string; expiresAt: number };

const failure = (error: unknown) =>
  isGuestSessionMissing(error)
    ? '받아 둔 명함을 찾을 수 없어요. 30일이 지났거나 이미 계정으로 옮겼어요'
    : error instanceof ApiError && error.status === 429
      ? '너무 여러 번 시도했어요. 잠시 뒤에 다시 눌러 주세요'
      : '이어받을 준비를 하지 못했어요. 다시 시도해 주세요';

/**
 * "앱에서 이어받기"(게스트의 받은 명함 화면). 앱 전용 주소로 앱을 연다(lib/app-url.ts).
 * 브라우저는 사용자가 누른 그 순간에 옮겨 가는 주소만 앱으로 넘긴다: 누른 뒤 이관 코드를 받아 오는 사이에 그 순간이 지나 막힌다.
 * 그래서 두 단계다: "앱에서 이어받기"를 누르면 이관 코드(10분)를 받고, 단추가 "앱 열기"로 바뀐다. "앱 열기"를 누르는 순간 앱 주소로 옮긴다.
 * 코드는 화면에 미리 받아 두지 않고(누르기 전에는 받지 않는다) 이 부품의 상태로만 쥔다. 10분이 지나면 처음으로 돌아간다.
 * 앱 주소로 옮긴 뒤 1.8초가 지나도 페이지가 그대로면(앱이 없거나 열리지 않음) 그 자리에서 안내와 웹에서 가입하는 길을 보인다.
 * 휴대폰이 아니면(데스크톱) 코드를 받지 않고 "휴대폰에서 열어 주세요"를 보인다(웹에서 가입하는 길은 화면의 "로그인 · 가입" 줄)
 */
export function OpenInApp({ onSignUp }: { onSignUp: () => void }) {
  const platform: Platform | null = useSyncExternalStore(
    subscribe,
    platformSnapshot,
    () => null,
  );
  const [step, setStep] = useState<Step>({ kind: 'idle' });
  const left = useRef(false);

  // 10분이 지나면 받은 코드를 버리고 처음으로
  const expiresAt = 'expiresAt' in step ? step.expiresAt : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const timer = setTimeout(
      () => setStep({ kind: 'idle' }),
      Math.max(0, expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expiresAt]);

  // 앱으로 넘어가면 페이지가 가려지거나 떠난다. 그 표시를 듣는다
  useEffect(() => {
    if (step.kind !== 'opening') return;
    left.current = false;
    const away = () => {
      if (document.visibilityState === 'hidden') left.current = true;
    };
    const gone = () => {
      left.current = true;
    };
    document.addEventListener('visibilitychange', away);
    window.addEventListener('pagehide', gone);
    // iOS는 앱이 깔려 있으면 "Dearby에서 열겠습니까?" 확인 창을 띄운다. 그동안 페이지는 보이지만 초점을 잃는다: 그때는 안내를 띄우지 않는다
    window.addEventListener('blur', gone);
    const timer = setTimeout(() => {
      if (!left.current && document.visibilityState === 'visible')
        setStep({ ...step, kind: 'failed' });
      else setStep({ ...step, kind: 'ready' });
    }, OPEN_WAIT_MS);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('pagehide', gone);
      window.removeEventListener('blur', gone);
    };
  }, [step]);

  // 휴대폰이 아니면 앱을 열 수 없다: 안내만 한다(웹에서 가입하는 길은 아래 "로그인 · 가입" 줄)
  if (platform === 'other')
    return (
      <div className="flex flex-col gap-1">
        <Text as="p" variant="body">
          앱에서 이어받으려면 휴대폰에서 이 화면을 열어 주세요
        </Text>
        <Text as="p" variant="caption" tone="muted">
          이 브라우저에서 가입하거나 로그인해도 받아 둔 명함이 내 연락처함으로
          옮겨져요
        </Text>
      </div>
    );

  const prepare = () => {
    setStep({ kind: 'preparing' });
    createGuestClaimCode().then(
      ({ code, expiresAt: at }) =>
        setStep({ kind: 'ready', code, expiresAt: Date.parse(at) }),
      (error: unknown) => {
        setStep({ kind: 'idle' });
        toast.error(failure(error));
      },
    );
  };
  // 누른 그 순간에 옮긴다(비동기 뒤로 미루지 않는다)
  const open = (code: string, at: number) => {
    setStep({ kind: 'opening', code, expiresAt: at });
    window.location.href = appClaimUrl(
      platform ?? 'ios',
      code,
      window.location.origin,
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {step.kind === 'idle' || step.kind === 'preparing' ? (
        <Button
          type="button"
          size="lg"
          block
          disabled={step.kind === 'preparing' || platform === null}
          onClick={prepare}
        >
          {step.kind === 'preparing' ? '준비하고 있어요' : '앱에서 이어받기'}
        </Button>
      ) : (
        <Button
          type="button"
          size="lg"
          block
          disabled={step.kind === 'opening'}
          onClick={() => open(step.code, step.expiresAt)}
        >
          {step.kind === 'failed' ? '다시 앱 열기' : '앱 열기'}
        </Button>
      )}
      {step.kind !== 'failed' && (
        <Text
          as="p"
          variant="caption"
          tone="muted"
          className="px-1"
          aria-live="polite"
        >
          {step.kind === 'ready' || step.kind === 'opening'
            ? '준비됐어요. "앱 열기"를 누르면 Dearby 앱이 열려요. 10분 안에 앱에서 가입하거나 로그인하면 받아 둔 명함이 내 연락처함으로 옮겨져요'
            : '앱을 먼저 설치한 뒤 눌러 주세요. 앱에서 10분 안에 가입하거나 로그인하면 받아 둔 명함이 내 연락처함으로 옮겨져요'}
        </Text>
      )}
      {step.kind === 'failed' && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg bg-card px-5 py-4 shadow-card"
        >
          <Text as="p" variant="body">
            앱에서 열리지 않았어요. 앱을 설치한 뒤 다시 눌러 주세요
          </Text>
          <Text as="p" variant="caption" tone="muted">
            웹에서 가입하거나 로그인해도 받아 둔 명함이 내 연락처함으로 옮겨져요
          </Text>
          <Button type="button" variant="mint" size="sm" onClick={onSignUp}>
            웹에서 가입 · 로그인
          </Button>
        </div>
      )}
    </div>
  );
}
