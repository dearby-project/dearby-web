import type { GitHubRepository } from '@/entities/project';

/** GitHub 저장소 이름은 대소문자를 가리지 않는다 */
export const sameName = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();

/** 더 가져온 것 · 공개 목록의 쪽들을 이어 붙이며 같은 이름은 한 번만 둔다(쪽을 넘기는 사이 순서가 바뀌면 같은 저장소가 또 온다) */
export function mergeRepositories(
  granted: GitHubRepository[] | null,
  pages: GitHubRepository[],
) {
  const items: GitHubRepository[] = [];
  for (const repository of [...(granted ?? []), ...pages])
    if (!items.some((other) => sameName(other.fullName, repository.fullName)))
      items.push(repository);
  return items;
}

/** GitHub App으로 더 가져온 결과 · 설치 상태 안내 */
export function installStatus({
  installed,
  granted,
  truncated,
}: {
  installed: 'install' | 'request' | null;
  granted: GitHubRepository[] | null;
  truncated: boolean;
}) {
  if (installed === 'install')
    return 'GitHub App 설치가 끝났어요. 다시 가져와 주세요';
  if (installed === 'request')
    return '조직 소유자에게 설치를 요청했어요. 승인된 뒤 다시 가져와 주세요';
  if (!granted) return null;
  if (truncated)
    return `일부만 가져왔어요(${granted.length}개). 목록에 없는 저장소는 직접 입력해 주세요`;
  return granted.length > 0
    ? `Dearby GitHub App에 내어 준 저장소 ${granted.length}개를 가져왔어요`
    : 'Dearby GitHub App에 내어 준 저장소가 없어요. GitHub에서 앱을 설치하고 저장소를 골라 주세요';
}

/** 검색하는 동안 남은 쪽을 받는 중이거나 찾는 것이 없으면 알린다(찾은 것은 목록이 보인다) */
export function searchStatus({
  searching,
  fetching,
  found,
  hasNextPage,
}: {
  searching: boolean;
  fetching: boolean;
  found: boolean;
  hasNextPage: boolean;
}) {
  if (!searching) return null;
  if (fetching) return '저장소를 더 불러와 찾는 중이에요';
  if (found) return null;
  return hasNextPage
    ? '불러온 저장소에는 없어요. 더 보기로 이어 찾거나 직접 입력해 주세요'
    : '찾는 저장소가 없어요. 직접 입력해 주세요';
}
