/** 시안은 notion.so/…처럼 스킴 없이 보여 주지만 서버는 스킴을 붙여 주지 않아 https://를 붙여 보낸다 */
export const withScheme = (url: string) =>
  !url || /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;
