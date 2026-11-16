import {
  exchangeCodeFromFragment,
  exchangeUrl as coreExchangeUrl,
} from '@/shared/core';

/** QR을 찍어 들어오는 화면의 경로(공용 코어의 exchangeUrl이 만드는 주소의 경로와 같다: `/x`) */
export const EXCHANGE_PATH = '/x';

/**
 * QR에 넣는 주소: `https://<웹 주소>/x#<코드>`. 모양은 공용 코어가 정한다(웹 · iOS · Android가 같은 주소를 만들고 읽는다).
 * 코드는 주소의 조각(# 뒤)이라 브라우저가 서버에 보내지 않는다(접근 기록 · Referer에 남지 않는다). 지금 열려 있는 웹의 주소를 쓴다
 */
export const exchangeUrl = (code: string) =>
  coreExchangeUrl(window.location.origin, code);

/** 주소의 조각에서 코드를 읽는다(공용 코어의 exchangeCodeFromFragment). 코드 모양이 아니면 null */
export const codeFromHash = (hash: string) =>
  exchangeCodeFromFragment(hash) ?? null;
