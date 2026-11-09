import type { ReactNode } from 'react';
import { Text } from '@dearby/design-system';

// 읽는 문서(이용약관 · 개인정보처리방침 · 오픈소스 라이선스)의 조각. 화면 제목은 AppShell 머리(h1)가 맡고 절 제목은 h2다.

export type DocumentPart = { id: string; title: string; body: ReactNode };

/**
 * 조항 문서(이용약관 · 개인정보 처리방침): 맨 위 한 줄(시행일), 서문(있으면), 목차, 절.
 * 목차 링크로 옮긴 절이 화면 머리 아래로 숨지 않는 것은 globals.css의 scroll-padding-top이 맡는다.
 */
export function LegalDocument({
  meta,
  intro,
  parts,
}: {
  meta: ReactNode;
  intro?: ReactNode;
  parts: DocumentPart[];
}) {
  return (
    <>
      <Text variant="caption" tone="muted" block>
        {meta}
      </Text>
      {intro && (
        <Text variant="body" className="mt-4">
          {intro}
        </Text>
      )}
      <nav aria-label="목차" className="mt-6">
        <ol className="flex flex-col gap-1.5">
          {parts.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`} className="underline-offset-2 hover:underline">
                <Text as="span" variant="body" tone="accent">
                  {title}
                </Text>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {parts.map(({ id, title, body }) => (
        <DocumentSection key={id} id={id} title={title}>
          {body}
        </DocumentSection>
      ))}
    </>
  );
}

/** 절 하나: 제목(h2)과 본문. 문단 · 목록 사이 간격은 여기서 준다 */
export function DocumentSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-10 flex flex-col gap-3 first:mt-0">
      <Text variant="subtitle" as="h2">
        {title}
      </Text>
      {children}
    </section>
  );
}

/** 본문 문단 */
export function DocumentParagraph({ children }: { children: ReactNode }) {
  return <Text variant="body">{children}</Text>;
}

/**
 * 이름과 값 묶음(위탁 · 국외 이전처럼 칸이 많은 표). 좁은 화면에서도 읽히게 표 대신 이름 위 값 아래로 쌓는다.
 * title을 주면 묶음 위에 작은 제목(h3)을 둔다
 */
export function DocumentFields({
  title,
  fields,
}: {
  title?: string;
  fields: [label: string, value: ReactNode][];
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      {title && (
        <Text variant="innerTitle" as="h3">
          {title}
        </Text>
      )}
      <dl className="flex flex-col gap-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <Text as="dt" variant="caption" tone="muted">
              {label}
            </Text>
            <Text as="dd" variant="body">
              {value}
            </Text>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 글머리 목록(ordered면 번호) */
export function DocumentList({
  items,
  ordered,
}: {
  items: ReactNode[];
  ordered?: boolean;
}) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List
      className={`flex flex-col gap-1.5 pl-5 ${ordered ? 'list-decimal' : 'list-disc'}`}
    >
      {items.map((item, i) => (
        <Text key={i} as="li" variant="body">
          {item}
        </Text>
      ))}
    </List>
  );
}
