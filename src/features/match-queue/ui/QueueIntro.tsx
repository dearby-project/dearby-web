'use client';

import type { CSSProperties } from 'react';
import { Button, Text } from '@dearby/design-system';
import type { QueueProgram } from '@/entities/activity';

// 위에서부터 번갈아 기우는 각도(시안 ㉒-0, ±2° 안)
const ROTATION = [0, -2, 2, -1.5, 1.5, -2, 2];
// 전환은 0.3초 안(2026-11-10 사용자 지시): 한 장이 올라오는 0.2초(globals.css queue-rise)를 뺀 나머지를 카드 사이 간격으로 쓴다
const STAGGER_TOTAL = 100;

/** 더미 속 카드 한 장의 자리: 위에서 n번째(0이 맨 위) */
function cardStyle(program: QueueProgram, n: number, count: number) {
  const style: Record<string, string | number> = {
    '--lift': `${n * -14}px`,
    '--sc': 1 - n * 0.045,
    '--rot': `${ROTATION[n % ROTATION.length]}deg`,
    transform: 'translateY(var(--lift)) scale(var(--sc)) rotate(var(--rot))',
    zIndex: 10 - n,
    // 아래 카드부터. 마지막(맨 위) 카드까지 0.3초 안에 끝나게 남는 시간을 카드 수로 나눈다
    animationDelay: `${((count - 1 - n) * STAGGER_TOTAL) / Math.max(count - 1, 1)}ms`,
  };
  if (program.cover) style.backgroundImage = `url(${program.cover})`;
  else style.background = program.color ?? '#007F80';
  return style as CSSProperties;
}

/**
 * 맞춤 대기열 진입 화면(시안 ㉒-0): 오늘의 카드가 아래에서 올라와 겹쳐 쌓인다. 아래 카드부터 차례로(시안은 70ms 간격 · 한 장 0.6초, 웹은 모두 합쳐 0.3초 안),
 * 위로 갈수록 14씩 올라가고 4.5%씩 작아지며 번갈아 기운다(globals.css queue-rise). 동작 줄이기면 바로 끝 모습이다.
 * programs는 위에 놓일 카드부터(지금 볼 카드가 맨 위)
 */
export function QueueIntro({
  programs,
  onStart,
}: {
  programs: QueueProgram[];
  onStart: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[34px] px-6 pb-20">
      <div aria-hidden className="relative h-[300px] w-[220px]">
        {programs.map((program, n) => (
          <span
            key={program.id}
            className="absolute inset-x-0 bottom-0 grid h-[260px] place-items-center overflow-hidden rounded-[22px] bg-[#ddd] bg-cover bg-center shadow-[0_10px_30px_rgba(20,32,31,.16),0_0_0_.5px_rgba(0,0,0,.04)] motion-safe:animate-queue-rise dark:bg-[#1A1D1F] dark:shadow-control"
            style={cardStyle(program, n, programs.length)}
          >
            {!program.cover && program.logo && (
              // eslint-disable-next-line @next/next/no-img-element -- 예시 로고(public/img), 64 고정
              <img
                src={program.logo}
                alt=""
                className="size-16 rounded-lg bg-white object-contain p-2.5 dark:bg-[#2A2E31]"
              />
            )}
          </span>
        ))}
      </div>
      <div className="text-center">
        <Text variant="section" className="mb-1.5">
          오늘 프로그램 {programs.length}개를 골랐어요
        </Text>
        <Text as="p" variant="caption" tone="muted">
          관심사와 팔로우를 바탕으로
        </Text>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-6 pb-9 md:px-4 md:pb-5">
        <Button size="lg" block data-queue-start onClick={onStart}>
          첫 카드 보기
        </Button>
      </div>
    </div>
  );
}
