import { useRef, useState } from 'react';
import { useMyProfile } from '@/entities/profile';
import {
  countGitHubContributions,
  type ContributionCount,
  type Repository,
} from '@/entities/project';

const keyOf = (fullName: string) => fullName.toLowerCase();
const COUNTS = ['commitCount', 'issueCount', 'pullRequestCount'] as const;

/**
 * 폼에서 센 GitHub 기여 수(#95). 저장소를 넣을 때와 다시 세기를 누를 때만 부른다(사용자마다 10분에 5번).
 * 서버가 센 숫자를 기록해 두었다가 저장할 때 붙이므로 결과는 화면에만 쓰고 저장 본문에는 넣지 않는다.
 * 실패해도 저장은 막지 않는다. 저장하기 전에 세는 중인 요청은 기다려(settled) 숫자가 저장에 붙게 한다
 */
export function useContributionCounts() {
  // GitHub를 연결하지 않았으면 404가 정해져 있어 부르지 않는다(프로필을 아직 모르면 불러 서버 안내를 받는다)
  const profile = useMyProfile();
  const canCount =
    !profile.data ||
    profile.data.socialLinks.some(
      (link) => link.type === 'github' && link.username,
    );
  // 소문자 이름 → 센 결과
  const [results, setResults] = useState<Record<string, ContributionCount>>({});
  const [pending, setPending] = useState<string[]>([]);
  const [error, setError] = useState<unknown>(null);
  const inFlight = useRef(new Set<Promise<void>>());

  const count = (fullNames: string[]) => {
    if (fullNames.length === 0) return;
    if (!canCount) return;
    const keys = fullNames.map(keyOf);
    setPending((current) => [...current, ...keys]);
    setError(null);
    const request = countGitHubContributions(fullNames)
      .then(
        (items) =>
          setResults((current) => ({
            ...current,
            ...Object.fromEntries(
              items.map((item) => [keyOf(item.fullName), item]),
            ),
          })),
        setError,
      )
      .finally(() => {
        inFlight.current.delete(request);
        setPending((current) => current.filter((key) => !keys.includes(key)));
      });
    inFlight.current.add(request);
  };

  /** 저장소 줄에 그릴 값: 새로 센 칸이 있으면 그 숫자, 얻지 못한 칸은 저장된 숫자(서버도 null로 덮지 않는다) */
  const shown = (repository: Repository): Repository => {
    const fresh = results[keyOf(repository.fullName)];
    if (!fresh) return repository;
    return {
      ...repository,
      commitCount: fresh.commitCount ?? repository.commitCount,
      issueCount: fresh.issueCount ?? repository.issueCount,
      pullRequestCount: fresh.pullRequestCount ?? repository.pullRequestCount,
      // 방금 센 숫자에는 기준 날짜를 붙이지 않는다(저장하면 서버가 센 시각을 준다)
      countedAt: COUNTS.some((field) => fresh[field] !== null)
        ? null
        : repository.countedAt,
    };
  };

  return {
    /** 셀 수 있는지(GitHub 연결) */
    available: canCount,
    count,
    shown,
    error,
    /** 세는 중인지 */
    counting: (fullName: string) => pending.includes(keyOf(fullName)),
    /** 이 폼에서 세었는지 */
    counted: (fullName: string) => keyOf(fullName) in results,
    /** 볼 수 없어 가져오기부터 다시 해야 하는지 */
    importRequired: (fullName: string) =>
      results[keyOf(fullName)]?.importRequired === true,
    /** 이 폼에서 센 숫자가 하나라도 있는지(저장해야 붙으므로 바꾼 것으로 친다) */
    hasNew: (fullNames: string[]) =>
      fullNames.some((name) => {
        const fresh = results[keyOf(name)];
        return fresh && COUNTS.some((field) => fresh[field] !== null);
      }),
    /** 넣을 때 셀 이름: 이 폼에서 이미 세었거나 세는 중인 것(뺐다가 다시 넣음)은 다시 부르지 않는다 */
    notCounted: (fullNames: string[]) =>
      fullNames.filter(
        (name) => !(keyOf(name) in results) && !pending.includes(keyOf(name)),
      ),
    /** 세는 중인 요청이 모두 끝나기를 기다린다(실패도 끝난 것, 기다리는 사이 새로 시작한 것까지) */
    settled: async () => {
      while (inFlight.current.size > 0) await Promise.all(inFlight.current);
    },
    /** 얻지 못한 칸이 있는지(다시 세기 대상) */
    missing: (repository: Repository) =>
      COUNTS.some((field) => repository[field] === null),
  };
}
