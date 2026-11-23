import { toast } from '@dearby/design-system';

/**
 * 주소 공유(계약 "상세의 주소와 공유하기"): 브라우저의 공유 창(Web Share API)이 있으면 "제목 · Dearby"와 주소를 넘기고,
 * 없으면 주소를 복사하고 "링크를 복사했어요"로 알린다. 공유 창에서 사용자가 취소하면(AbortError) 아무 말도 하지 않는다
 */
export async function shareLink(data: { title: string; url: string }) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: data.title,
        text: `${data.title} · Dearby`,
        url: data.url,
      });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // 공유 창을 열지 못하면 복사로 넘어간다
    }
  }
  try {
    await navigator.clipboard.writeText(data.url);
  } catch {
    toast.error('복사하지 못했어요');
    return;
  }
  toast('링크를 복사했어요');
}
