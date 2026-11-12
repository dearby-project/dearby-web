// 개설 시작 카드의 그림. 바깥 이미지 없이 브랜드 토큰 색(currentColor 대신 fill-/stroke- 토큰)으로 그려 라이트 · 다크에서 같이 보인다.
// 프로그램: 겹쳐 쌓인 회차 달력과 책. 이벤트: 하루 달력과 마이크
export function ProgramArt() {
  return (
    <svg viewBox="0 0 160 96" aria-hidden="true" className="h-full w-auto">
      <rect
        x="30"
        y="14"
        width="84"
        height="62"
        rx="9"
        className="fill-background stroke-primary/40"
        strokeWidth="1.5"
      />
      <rect
        x="22"
        y="22"
        width="84"
        height="62"
        rx="9"
        className="fill-background stroke-primary/60"
        strokeWidth="1.5"
      />
      <rect
        x="14"
        y="30"
        width="84"
        height="58"
        rx="9"
        className="fill-background stroke-primary"
        strokeWidth="2"
      />
      <path d="M14 46h84" className="stroke-primary" strokeWidth="2" />
      <path
        d="M34 24v10M78 24v10"
        className="stroke-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3].map((i) => (
        <circle
          key={i}
          cx={30 + i * 17}
          cy={62}
          r="4.2"
          className={i < 3 ? 'fill-primary' : 'fill-primary/25'}
        />
      ))}
      <path
        d="M104 78c10-6 22-6 30 0v-30c-8-6-20-6-30 0v30Zm30 0c8-6 16-6 22 0v-30c-6-6-14-6-22 0"
        className="fill-primary/20 stroke-primary"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EventArt() {
  return (
    <svg viewBox="0 0 160 96" aria-hidden="true" className="h-full w-auto">
      <path
        d="M20 18l4 6M40 10v8M132 12l-3 7M146 30l-7 3"
        className="stroke-primary/50"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect
        x="26"
        y="26"
        width="70"
        height="62"
        rx="9"
        className="fill-background stroke-primary"
        strokeWidth="2"
      />
      <path d="M26 44h70" className="stroke-primary" strokeWidth="2" />
      <path
        d="M44 20v12M78 20v12"
        className="stroke-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="61" cy="66" r="12" className="fill-primary" />
      <path
        d="M61 59.5l1.9 4 4.3.5-3.2 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.2-3 4.3-.5 1.9-4Z"
        className="fill-primary-foreground"
      />
      <rect
        x="108"
        y="30"
        width="22"
        height="36"
        rx="11"
        className="fill-background stroke-primary"
        strokeWidth="2"
      />
      <path
        d="M102 56a17 17 0 0 0 34 0M119 73v12M108 85h22"
        className="stroke-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
