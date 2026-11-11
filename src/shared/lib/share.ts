import { toast } from '@dearby/design-system';

/**
 * 주소 공유: 브라우저의 공유 창(Web Share API)이 있으면 그것을 열고, 없으면 주소를 복사하고 토스트로 알린다.
 * 공유 창에서 사용자가 취소하면(AbortError) 아무 말도 하지 않는다
 */
export async function shareLink(data: { title: string; url: string }) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data);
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
  toast('주소를 복사했어요');
}
