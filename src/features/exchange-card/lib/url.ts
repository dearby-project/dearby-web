/** QR을 찍어 들어오는 화면의 경로(docs/api/card-exchange.md "QR에 넣는 것": 웹 주소와 경로는 웹과 앱이 정한다) */
export const EXCHANGE_PATH = '/x';

/**
 * QR에 넣는 주소: `https://<웹 주소>/x#<코드>`. 코드는 주소의 조각(# 뒤)이라 브라우저가 서버에 보내지 않는다
 * (접근 기록 · Referer에 남지 않는다). 지금 열려 있는 웹의 주소를 쓴다
 */
export const exchangeUrl = (code: string) =>
  `${window.location.origin}${EXCHANGE_PATH}#${code}`;

/** 주소의 조각에서 코드를 읽는다. 서버가 만드는 코드는 URL에 그대로 쓸 수 있는 43자다. 그 모양이 아니면 null */
export const codeFromHash = (hash: string) => {
  const code = hash.replace(/^#/, '');
  return /^[A-Za-z0-9_-]{20,128}$/.test(code) ? code : null;
};
