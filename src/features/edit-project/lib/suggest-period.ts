// 작업 기간 제안 규칙(#79, 2026-11-10 조율 세션 추천 · 사용자 확정 전). 규칙은 이 파일에만 둔다.
// 가져온 저장소의 날짜와 App Store 첫 출시일은 근거일 뿐 확인된 작업 기간이 아니고, 저장하지 않고 폼 안에서만 쓴다.

/** 마지막 push가 이 달 수 안이면 진행 중으로 본다 */
const ACTIVE_MONTHS = 3;

export type RepositoryDates = {
  fork: boolean;
  createdAt: string;
  pushedAt: string | null;
};

export type PeriodSuggestion = {
  /** 연·월("2024-02") */
  from: string;
  /** null이면 진행 중 */
  to: string | null;
  /** 무엇으로 셈했는지(안내 문장) */
  basis: 'repository' | 'app';
};

/** 사용자 시간대의 연·월 */
const yearMonth = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const times = (values: string[]) =>
  values.map((value) => new Date(value).getTime()).filter(Number.isFinite);

/**
 * 시작: 포크를 뺀 저장소 가운데 가장 이른 만든 날의 달(포크만 있으면 그 가운데 가장 이른 달).
 *       저장소가 없으면 App Store 첫 출시일 가운데 가장 이른 달.
 * 끝: 저장소의 가장 늦은 push(없으면 만든 날)가 최근 3달 안이면 진행 중, 아니면 그 달. 앱만 있으면 진행 중.
 *     끝은 시작보다 앞서지 않는다: push한 적 없는 포크는 마지막 push(원본의 것)가 포크한 날보다 앞이라, 그때는 시작과 같은 달로 본다.
 * 근거가 없거나 날짜를 읽을 수 없으면 null
 */
export function suggestPeriod(
  repositories: RepositoryDates[],
  releases: string[],
  now = new Date(),
): PeriodSuggestion | null {
  const own = repositories.filter((repository) => !repository.fork);
  const created = times(
    (own.length > 0 ? own : repositories).map((r) => r.createdAt),
  );
  if (created.length > 0) {
    const first = Math.min(...created);
    const last = Math.max(
      first,
      ...times(repositories.map((r) => r.pushedAt ?? r.createdAt)),
    );
    const active = new Date(now);
    active.setMonth(active.getMonth() - ACTIVE_MONTHS);
    return {
      from: yearMonth(new Date(first)),
      to: last >= active.getTime() ? null : yearMonth(new Date(last)),
      basis: 'repository',
    };
  }
  const released = times(releases);
  return released.length > 0
    ? {
        from: yearMonth(new Date(Math.min(...released))),
        to: null,
        basis: 'app',
      }
    : null;
}
