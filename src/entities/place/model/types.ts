/** 장소 검색 결과 한 줄(GET /v1/places/search · reverse). 좌표를 못 찾은 결과는 lat · lng가 둘 다 null이다 */
export type PlaceSearchItem = {
  /** 건물 이름. 없으면 null */
  name: string | null;
  /** 도로명주소(OSM이면 한국식 순서로 맞춘 주소) */
  address: string;
  jibunAddress: string | null;
  /** 목록 행의 장소 줄("서울 관악구"). 모르면 null */
  short: string | null;
  regionCode: string | null;
  lat: number | null;
  lng: number | null;
};

/** 검색 응답. source가 OSM이면 결과 아래에 출처("검색 © OpenStreetMap 기여자")를 보인다 */
export type PlaceSearchResponse = {
  items: PlaceSearchItem[];
  source: 'JUSO' | 'OSM';
};

/**
 * 장소를 적는 폼의 값. 이름 · 주소 · 짧은 꼴은 글이고(없으면 ''), 좌표는 숫자로 그대로 둔다(화면에 칸이 없다).
 * 좌표는 둘이 함께 있거나 함께 없다
 */
export type PlaceValue = {
  name: string;
  address: string;
  short: string;
  lat: number | null;
  lng: number | null;
};
