import { Icon, RowList, Text } from '@dearby/design-system';
import { DocumentSection } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import {
  readFontLicense,
  readPackageLicenses,
  type LicenseGroup,
} from '../lib/read-licenses';

/** 지도 · 장소 검색이 쓰는 타일과 데이터의 출처 표기(지도 오른쪽 아래 출처와 같은 이름). Leaflet 자체는 아래 패키지 목록에 실린다 */
const DATA_SOURCES = [
  {
    name: 'OpenStreetMap 기여자',
    note: '지도 타일과 장소 검색 데이터 © OpenStreetMap 기여자, ODbL(Open Database License)',
    href: 'https://www.openstreetmap.org/copyright',
  },
  {
    name: '브이월드(VWorld)',
    note: '배경지도 © 국토교통부 브이월드',
    href: 'https://www.vworld.kr',
  },
  {
    name: '도로명주소 안내시스템',
    note: '주소 검색 · 좌표 © 행정안전부',
    href: 'https://business.juso.go.kr',
  },
];

/**
 * 오픈소스 라이선스(/licenses, 설정 바닥 줄 ㉗-h). 글꼴과 런타임 패키지의 이름 · 버전 · 라이선스와 고지문을 빌드 때 모아 그린다.
 * 서버 컴포넌트라 읽기는 프리렌더 때 한 번이고, 고지문은 네이티브 details로 접어 둔다(자바스크립트 없이 열린다).
 */
export function LicensesPage() {
  return (
    <AppShell title="오픈소스 라이선스">
      <DocumentSection id="fonts" title="글꼴">
        <LicenseRow group={readFontLicense()} />
      </DocumentSection>
      <DocumentSection id="data" title="지도와 장소 데이터">
        <RowList inset={0}>
          {DATA_SOURCES.map(({ name, note, href }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 py-3"
            >
              <Text variant="body" className="min-w-0 flex-1 break-words">
                {name}
                <Text
                  as="span"
                  variant="caption"
                  tone="muted"
                  className="block"
                >
                  {note}
                </Text>
              </Text>
              <Icon
                name="chevronRight"
                className="size-4 shrink-0 text-muted-foreground"
              />
            </a>
          ))}
        </RowList>
      </DocumentSection>
      <DocumentSection id="packages" title="패키지">
        <RowList inset={0}>
          {readPackageLicenses().map((group) => (
            <LicenseRow
              key={`${group.packages[0].name}@${group.packages[0].version}`}
              group={group}
            />
          ))}
        </RowList>
      </DocumentSection>
    </AppShell>
  );
}

/**
 * 라이선스 본문이 같은 패키지 묶음 하나. 닫혀 있으면 이름 · 버전(여럿이면 첫 이름과 외 몇 개)과 식별자,
 * 열면 여럿일 때 모든 이름 · 버전과 본문
 */
function LicenseRow({
  group: { license, packages, text },
}: {
  group: LicenseGroup;
}) {
  const [first] = packages;
  const many = packages.length > 1;
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <Text variant="body" className="min-w-0 flex-1 break-words">
          {first.name}
          <Text as="span" tone="muted" tabular>
            {' '}
            {many ? `외 ${packages.length - 1}개` : first.version}
          </Text>
        </Text>
        <Text variant="caption" tone="muted" nowrap>
          {license}
        </Text>
        <Icon
          name="chevronDown"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-3 pb-4">
        {many && (
          <ul className="flex flex-col gap-0.5">
            {packages.map(({ name, version }) => (
              <Text key={`${name}@${version}`} as="li" variant="caption">
                {name}
                <Text as="span" variant="caption" tone="muted" tabular>
                  {' '}
                  {version}
                </Text>
              </Text>
            ))}
          </ul>
        )}
        {text && (
          <Text
            as="pre"
            variant="caption"
            tone="muted"
            className="overflow-x-auto whitespace-pre-wrap break-words"
          >
            {text}
          </Text>
        )}
      </div>
    </details>
  );
}
