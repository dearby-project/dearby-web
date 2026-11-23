/** 내 주변 · 조직 주변의 반경(km). 처음은 10 */
export const RADII = [3, 10, 30] as const;
export type Radius = (typeof RADII)[number];
export const DEFAULT_RADIUS: Radius = 10;

/**
 * 지역으로 찾기의 조건 하나(계약 "지역으로 찾기": 내 주변 · 온라인 · 시 · 도 가운데 하나). 주소(/discover/region)에 그대로 실려
 * 뒤로 가기와 공유가 된다: ?near=1&radius=10 · ?online=1 · ?region=서울&city=서울 관악구 · ?org=조직id&radius=10
 */
export type RegionCondition =
  | { kind: 'none' }
  | { kind: 'near'; radius: Radius }
  | { kind: 'online' }
  | { kind: 'region'; region: string; city: string | null }
  | { kind: 'org'; id: string; radius: Radius };

export const REGION_PATH = '/discover/region';

const radiusOf = (value: string | null): Radius =>
  RADII.find((radius) => String(radius) === value) ?? DEFAULT_RADIUS;

export function parseCondition(
  get: (name: string) => string | null,
): RegionCondition {
  const org = get('org');
  if (org) return { kind: 'org', id: org, radius: radiusOf(get('radius')) };
  if (get('near')) return { kind: 'near', radius: radiusOf(get('radius')) };
  if (get('online')) return { kind: 'online' };
  const region = get('region');
  if (region) return { kind: 'region', region, city: get('city') };
  return { kind: 'none' };
}

/** 조건의 주소. 조건이 없으면 쿼리 없는 주소 */
export function conditionHref(condition: RegionCondition) {
  const query = new URLSearchParams();
  switch (condition.kind) {
    case 'near':
      query.set('near', '1');
      query.set('radius', String(condition.radius));
      break;
    case 'online':
      query.set('online', '1');
      break;
    case 'region':
      query.set('region', condition.region);
      if (condition.city) query.set('city', condition.city);
      break;
    case 'org':
      query.set('org', condition.id);
      query.set('radius', String(condition.radius));
      break;
  }
  const text = query.toString();
  return text ? `${REGION_PATH}?${text}` : REGION_PATH;
}

/** 위치는 약 110m 단위(소수 셋째 자리)로 줄여 보낸다(서버 문서 "위치 프라이버시") */
export const nearOf = (latitude: number, longitude: number) =>
  `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
