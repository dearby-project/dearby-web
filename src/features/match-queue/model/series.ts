/**
 * 시리즈 카드의 대표 활동 이름(dearby-server docs/api/recommendation.md "클라이언트 안내"): 시리즈 이름 아래 한 줄에 쓴다.
 * 대표 활동 이름이 시리즈 이름으로 시작하면 그 뒤만 쓴다("백엔드 부트캠프 11기" → "11기").
 * 남는 게 없거나 시리즈 이름으로 시작하지 않으면 활동 이름 그대로다
 */
export function roundName(seriesName: string, activityName: string) {
  const series = seriesName.trim();
  const activity = activityName.trim();
  if (!series || !activity.startsWith(series)) return activity;
  const rest = activity
    .slice(series.length)
    .replace(/^[\s\-–—:·|/]+/, '')
    .trim();
  return rest || activity;
}
