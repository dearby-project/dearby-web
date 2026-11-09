import { create } from 'zustand';

type LoginModalState = {
  open: boolean;
  /** 로그인하면 이어서 갈 주소(명함·내 프로필을 눌러 열었을 때) */
  next: string | null;
  /** 닫은 뒤 포커스를 돌려줄 요소(연 버튼) */
  returnFocus: HTMLElement | null;
  /** 로그인 요청 중(애플·구글 증표 교환, 디스코드로 떠나기 전) */
  busy: boolean;
  /** 시트에 보일 실패 안내 */
  error: string | null;
};

/** 로그인 시트는 화면에 하나다(LoginModal). 화면 머리 버튼·메뉴·로그인 화면 막기가 모두 이것으로 연다. */
export const useLoginModal = create<LoginModalState>()(() => ({
  open: false,
  next: null,
  returnFocus: null,
  busy: false,
  error: null,
}));

export function openLogin(next: string | null = null) {
  const active = document.activeElement;
  useLoginModal.setState({
    open: true,
    next,
    returnFocus:
      active instanceof HTMLElement && active !== document.body ? active : null,
    error: null,
  });
}

export function closeLogin() {
  useLoginModal.setState({ open: false });
}
