// 같은 App Store 앱인지는 주소 글자가 아니라 앱 번호로 본다: App Store Connect에서 받은 주소는 나라가 없고(…/app/id123),
// 링크로 넣은 같은 앱은 …/kr/app/이름/id123 모양일 수 있다

const appStoreId = (url: string) =>
  /^https:\/\/apps\.apple\.com\/(?:.*\/)?id(\d+)/.exec(url)?.[1] ?? null;

/** 이미 넣은 앱(added, 저장하는 모양의 주소)에 같은 앱이 있는지. App Store 주소끼리는 앱 번호로, 그 밖은 주소 그대로 견준다 */
export function isAppAdded(added: string[], url: string) {
  const id = appStoreId(url);
  return added.some(
    (other) => other === url || (id !== null && appStoreId(other) === id),
  );
}
