// 서버 GitHubRepository.FULL_NAME_PATTERN과 같은 규칙(dearby-server docs/api/project.md "GitHub 저장소"):
// 소유자는 영문·숫자로 시작하고 영문·숫자·_·-로 39자까지, 저장소는 영문·숫자·.·_·-로 100자까지(.과 ..은 안 된다)
const FULL_NAME =
  /^[A-Za-z0-9][A-Za-z0-9_-]{0,38}\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,100}$/;

/** 소유자/저장소 모양인지 */
export const isRepositoryName = (value: string) => FULL_NAME.test(value);
