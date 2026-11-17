import { RowList, Text, type Activity } from '@dearby/design-system';
import { discoverRow, FeedRow } from '@/entities/activity';
import type { QueueItem } from '../model/types';

// 일러스트 색(시안 ㉒-b의 SVG 값 → 웹 토큰). 청록 = accent-foreground · primary, 흰 면 = card, 민트 = mint.
// 중간 색은 청록을 카드 면에 섞어 만들어 다크에서도 같은 관계로 바뀐다
const TEAL = 'var(--accent-foreground)';
const SURFACE = 'var(--card)';
const tint = (percent: number) =>
  `color-mix(in oklab, ${TEAL} ${percent}%, ${SURFACE})`;
const stop = (color: string) => ({ stopColor: color });

/**
 * 맞춤 대기열을 다 봤을 때(시안 ㉒-b): 일러스트 + 제목 + 보조 문구 한 묶음이 상단 바 아래부터 행동 줄 위까지의 정중앙에 온다.
 * 일러스트는 시안에 그려진 인라인 SVG 그대로다(2026-11-10 사용자 결정: 체크 배지 + 겹친 카드 더미 + 반짝이, 280).
 * 모양 · 자리 · 기울기는 시안 값이고 색만 웹 토큰으로 옮겼다. 흰 광택은 다크에서 면이 뿌옇게 뜨지 않게 옅게 한다. 화면이 낮으면 줄어든다.
 * exhausted: 더 받아도 묶음이 그대로였거나 오늘 고른 활동이 없을 때(서버 안내 "오늘 더 고를 활동이 없어요")
 * bookmarked: 이번 묶음에서 찜한 활동(대기열 응답의 bookmarked, 2026-11-17 결정 "다시 볼 곳"). 있으면 문구 아래에 목록으로 보이고 행을 누르면 그 활동으로 간다.
 * 목록이 있으면 일러스트가 작아지고 화면이 모자라면 이 자리 안에서 스크롤한다
 */
export function QueueEnd({
  exhausted,
  bookmarked,
  nowMin,
  onSelect,
}: {
  exhausted: boolean;
  bookmarked: QueueItem[];
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  const hasList = bookmarked.length > 0;
  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain text-center">
      <div className="m-auto flex w-full flex-col items-center">
        <svg
          viewBox="0 0 280 280"
          aria-hidden
          className={`mb-2 aspect-square h-[280px] shrink ${hasList ? 'max-h-[30%]' : 'max-h-[45%]'}`}
        >
          <defs>
            <radialGradient id="queue-end-badge" cx="36%" cy="28%" r="80%">
              <stop offset="0" style={stop(tint(55))} />
              <stop offset=".45" style={stop(tint(88))} />
              <stop offset="1" style={stop('var(--primary)')} />
            </radialGradient>
            <radialGradient id="queue-end-gloss" cx="40%" cy="22%" r="55%">
              <stop offset="0" stopColor="#fff" stopOpacity=".75" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="queue-end-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={stop(SURFACE)} />
              <stop offset="1" style={stop(tint(15))} />
            </linearGradient>
            <linearGradient id="queue-end-back" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={stop(tint(20))} />
              <stop offset="1" style={stop(tint(38))} />
            </linearGradient>
            <linearGradient id="queue-end-spark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={stop(tint(38))} />
              <stop offset="1" style={stop(tint(88))} />
            </linearGradient>
            <filter
              id="queue-end-soft"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation="9" />
            </filter>
            <filter
              id="queue-end-drop"
              x="-30%"
              y="-30%"
              width="160%"
              height="170%"
            >
              <feDropShadow
                dx="0"
                dy="10"
                stdDeviation="8"
                floodOpacity=".18"
                style={{ floodColor: 'var(--primary)' }}
              />
            </filter>
            <filter
              id="queue-end-drop-small"
              x="-30%"
              y="-30%"
              width="160%"
              height="170%"
            >
              <feDropShadow
                dx="0"
                dy="5"
                stdDeviation="4"
                floodOpacity=".16"
                style={{ floodColor: 'var(--primary)' }}
              />
            </filter>
          </defs>
          <ellipse
            cx="140"
            cy="246"
            rx="92"
            ry="15"
            opacity=".16"
            filter="url(#queue-end-soft)"
            style={{ fill: TEAL }}
          />
          <g transform="rotate(-9 128 150)" filter="url(#queue-end-drop)">
            <rect
              x="52"
              y="92"
              width="152"
              height="118"
              rx="24"
              fill="url(#queue-end-back)"
            />
            <rect
              x="52"
              y="92"
              width="152"
              height="118"
              rx="24"
              fill="url(#queue-end-gloss)"
              className="dark:opacity-30"
            />
          </g>
          <g transform="rotate(5 140 158)" filter="url(#queue-end-drop)">
            <rect
              x="58"
              y="98"
              width="164"
              height="122"
              rx="26"
              fill="url(#queue-end-front)"
            />
            <rect
              x="58"
              y="98"
              width="164"
              height="122"
              rx="26"
              fill="url(#queue-end-gloss)"
              className="dark:opacity-30"
            />
            <rect
              x="80"
              y="124"
              width="38"
              height="38"
              rx="12"
              style={{ fill: tint(20) }}
            />
            <rect
              x="128"
              y="128"
              width="70"
              height="12"
              rx="6"
              style={{ fill: tint(26) }}
            />
            <rect
              x="128"
              y="148"
              width="48"
              height="10"
              rx="5"
              style={{ fill: tint(15) }}
            />
            <rect
              x="80"
              y="178"
              width="118"
              height="10"
              rx="5"
              style={{ fill: tint(15) }}
            />
          </g>
          <g filter="url(#queue-end-drop)">
            <circle cx="196" cy="96" r="48" style={{ fill: SURFACE }} />
            <circle cx="196" cy="96" r="42" fill="url(#queue-end-badge)" />
            <circle
              cx="196"
              cy="96"
              r="42"
              fill="url(#queue-end-gloss)"
              className="dark:opacity-30"
            />
            <path
              d="M176 97 L190 110 L217 82"
              fill="none"
              stroke="#fff"
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g filter="url(#queue-end-drop-small)">
            <path
              d="M58 44 C60 58 64 62 78 64 C64 66 60 70 58 84 C56 70 52 66 38 64 C52 62 56 58 58 44 Z"
              fill="url(#queue-end-spark)"
            />
            <path
              d="M58 44 C60 58 64 62 78 64 C64 66 60 70 58 84 C56 70 52 66 38 64 C52 62 56 58 58 44 Z"
              fill="url(#queue-end-gloss)"
              className="dark:opacity-30"
            />
            <path
              d="M238 190 C239 199 242 202 251 203 C242 204 239 207 238 216 C237 207 234 204 225 203 C234 202 237 199 238 190 Z"
              fill="url(#queue-end-spark)"
            />
            <circle cx="96" cy="58" r="5" style={{ fill: tint(38) }} />
            <circle cx="258" cy="150" r="4" style={{ fill: tint(38) }} />
          </g>
        </svg>
        <Text variant="section" className="mb-2">
          {exhausted ? '오늘 더 고를 활동이 없어요' : '오늘 대기열을 다 봤어요'}
        </Text>
        <Text as="p" variant="body" tone="muted">
          내일 새 활동을 골라 드려요
        </Text>
        {hasList && (
          <section
            aria-labelledby="queue-bookmarked"
            className="mt-6 w-full px-3 text-left"
          >
            <Text id="queue-bookmarked" as="h3" variant="subtitle">
              이번 묶음에서 찜한 활동
            </Text>
            <RowList>
              {bookmarked.map((item) => (
                <FeedRow
                  key={item.activity.id}
                  row={discoverRow(item.activity, nowMin)}
                  onSelect={onSelect}
                />
              ))}
            </RowList>
          </section>
        )}
      </div>
    </div>
  );
}
