import { create } from 'zustand';

type InquiryModalState = {
  open: boolean;
  /** 닫은 뒤 포커스를 돌려줄 요소(연 버튼, 로그인 시트에서 넘어왔으면 로그인 시트를 연 버튼) */
  returnFocus: HTMLElement | null;
  /** 보내는 중. 이 동안은 시트를 닫지 못한다 */
  busy: boolean;
};

/** 문의 시트는 화면에 하나다(InquiryModal). 설정의 지원팀 문의하기 줄과 로그인 시트의 문의하기 버튼이 openInquiry로 연다 */
export const useInquiryModal = create<InquiryModalState>()(() => ({
  open: false,
  returnFocus: null,
  busy: false,
}));

/** returnFocus를 주지 않으면 지금 초점이 있는 요소로 돌린다 */
export function openInquiry(returnFocus?: HTMLElement | null) {
  const active = document.activeElement;
  useInquiryModal.setState({
    open: true,
    returnFocus:
      returnFocus ??
      (active instanceof HTMLElement && active !== document.body
        ? active
        : null),
  });
}

export function closeInquiry() {
  useInquiryModal.setState({ open: false });
}
