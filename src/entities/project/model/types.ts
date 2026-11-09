// 프로젝트 API(dearby-server docs/api/project.md)의 모양 중 웹이 쓰는 칸

/** 관련 앱. App Store에서 찾은 앱만 iconUrl이 있고, 나머지는 이름 첫 글자로 보인다 */
export type RelatedApp = {
  url: string;
  name: string | null;
  iconUrl: string | null;
};

export type Project = {
  id: string;
  name: string;
  /** 작업 기간의 시작·끝 연·월("2025-03"). to가 null이면 진행 중 */
  from: string;
  to: string | null;
  relatedApps: RelatedApp[];
  gitHubRepositories: { fullName: string }[];
};
