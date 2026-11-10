import { useMutation } from '@tanstack/react-query';
import { authorizedFetch, isSignedIn } from '@/entities/session';
import { ApiError } from '@/shared/api';
import { useInquiryModal } from './inquiry-modal';

/** 보내는 문의. 서버가 준 안내 문장이 있는 400은 그대로, 나머지는 고정 문장 */
export function inquiryErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 429)
      return '지금은 문의를 받지 못해요. 잠시 뒤 다시 시도해 주세요';
    if (error.status === 400 && error.detail) return error.detail;
  }
  return '문의를 보내지 못했어요. 다시 시도해 주세요';
}

/**
 * 문의 보내기(POST /v1/inquiries). 로그인한 상태면 Bearer가 붙어 서버가 보낸 사용자를 함께 저장하고, 아니면 헤더 없이 간다.
 * 첫 refresh가 끝나기 전이면 끝날 때까지 기다려 로그인한 사용자가 비로그인으로 가지 않게 한다.
 * 보내는 동안 시트가 닫히지 않게 busy를 켠다
 */
export function useSendInquiry() {
  return useMutation({
    mutationFn: async (body: { email: string; content: string }) => {
      await isSignedIn();
      return authorizedFetch<{ id: string }>('/v1/inquiries', {
        method: 'POST',
        body,
      });
    },
    onMutate: () => useInquiryModal.setState({ busy: true }),
    onSettled: () => useInquiryModal.setState({ busy: false }),
  });
}
