import 'server-only';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// 오픈소스 라이선스 페이지의 내용은 빌드(프리렌더) 때 package-lock.json과 node_modules에서 읽는다.
// 페이지는 dynamic 'error'라 요청 때 다시 읽지 않는다(배포된 함수에는 node_modules가 없다).
// 고지가 빠지지 않게 npm이 런타임 의존성으로 표시한 패키지(lock에서 dev · devOptional이 아닌 것)를 모두 싣는다.
// 그래서 브라우저 번들에 들어가지 않는 Next의 빌드 도구(postcss · caniuse-lite 등)도 함께 실린다. 넓으면 고지가 남을 뿐이고 좁으면 빠진다.
// 선택 설치(optional: Next 이미지 최적화의 sharp와 플랫폼별 바이너리)와 이 서비스의 디자인 시스템(@dearby)은 뺀다.

export type LicenseGroup = {
  /** package.json의 license(SPDX 식별자) */
  license: string;
  packages: { name: string; version?: string }[];
  /** 라이선스 파일 본문. 패키지에 파일이 없으면 null(식별자만 보인다) */
  text: string | null;
};

type LockEntry = {
  name?: string;
  version: string;
  license?: string;
  dev?: boolean;
  devOptional?: boolean;
  optional?: boolean;
};

// 빌드 때만 읽으니 Turbopack이 이 경로들을 서버 결과물에 담지(추적하지) 않게 한다
const at = (...path: string[]) =>
  join(/*turbopackIgnore: true*/ process.cwd(), ...path);
const read = (...path: string[]) => readFileSync(at(...path), 'utf8').trim();

function licenseText(dir: string) {
  const file = readdirSync(at(dir)).find((f) =>
    /^(licen[cs]e|copying)/i.test(f),
  );
  return file ? read(dir, file) : null;
}

/** 런타임 의존성을 라이선스 본문이 같은 것끼리 묶는다(Radix 40여 개가 한 본문). 첫 패키지 이름 순 */
export function readPackageLicenses(): LicenseGroup[] {
  const { packages } = JSON.parse(read('package-lock.json')) as {
    packages: Record<string, LockEntry>;
  };
  const groups = new Map<string, LicenseGroup>();
  for (const [dir, entry] of Object.entries(packages)) {
    if (!dir || entry.dev || entry.devOptional || entry.optional) continue;
    const name = entry.name ?? dir.split('node_modules/').pop()!;
    if (name.startsWith('@dearby/')) continue;
    const license = entry.license ?? '표기 없음';
    const text = licenseText(dir);
    const key = `${license}\n${text}`;
    const group = groups.get(key) ?? { license, packages: [], text };
    if (
      !group.packages.some(
        (p) => p.name === name && p.version === entry.version,
      )
    )
      group.packages.push({ name, version: entry.version });
    groups.set(key, group);
  }
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name);
  return [...groups.values()]
    .map((g) => ({ ...g, packages: g.packages.sort(byName) }))
    .sort((a, b) => byName(a.packages[0], b.packages[0]));
}

/** 디자인 시스템이 싣는 글꼴 Pretendard의 SIL OFL 1.1 전문(디자인 시스템 패키지의 파일 그대로) */
export function readFontLicense(): LicenseGroup {
  return {
    license: 'OFL-1.1',
    packages: [{ name: 'Pretendard' }],
    text: read(
      'node_modules/@dearby/design-system/static/fonts/pretendard/LICENSE.txt',
    ),
  };
}
