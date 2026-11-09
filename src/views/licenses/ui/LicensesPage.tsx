import { Icon, RowList, Text } from '@dearby/design-system';
import { DocumentSection } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import {
  readFontLicense,
  readPackageLicenses,
  type LicenseGroup,
} from '../lib/read-licenses';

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
            className="overflow-x-auto font-mono whitespace-pre-wrap break-words"
          >
            {text}
          </Text>
        )}
      </div>
    </details>
  );
}
