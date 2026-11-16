import { qrModules, qrPath } from '@/shared/lib';

/** 글자의 QR 그림(검은 칸만 그린 SVG, 바탕은 놓는 쪽의 흰 면). margin은 둘레에 비울 칸 수 */
export function QrSvg({
  text,
  margin = 0,
  className,
}: {
  text: string;
  margin?: number;
  className?: string;
}) {
  const modules = qrModules(text);
  const size = modules.length + margin * 2;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
    >
      <path d={qrPath(modules, margin)} fill="#000" />
    </svg>
  );
}
