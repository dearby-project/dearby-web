// 달 아이콘(설정의 화면 모드 줄). 디자인 시스템 아이콘(icons.ts)에 없어 같은 그리기 규칙(24 칸, 선 1.8, 둥근 끝)으로 웹에 둔다
export function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" />
    </svg>
  );
}
