// QR 코드(ISO/IEC 18004) 만들기: 바이트 모드, 오류 정정 M, 버전 1~10(M에서 213바이트까지).
// 명함 교환 주소(https://<웹 주소>/x#<코드 43자>)를 그리는 데만 써서 그 범위만 만든다. 의존성을 더하지 않으려고 직접 둔다.
// 순서는 표준 그대로다: 데이터 코드워드 → 블록마다 리드 솔로몬 → 섞기 → 기능 무늬 → 지그재그로 놓기 → 마스크 여덟 가운데 벌점이 가장 낮은 것

/** 버전 1~10, 오류 정정 M: [블록마다 오류 정정 코드워드 수, 짧은 블록 수, 짧은 블록의 데이터 코드워드 수, 긴 블록 수(데이터 +1)] */
const BLOCKS: [number, number, number, number][] = [
  [10, 1, 16, 0],
  [16, 1, 28, 0],
  [26, 1, 44, 0],
  [18, 2, 32, 0],
  [24, 2, 43, 0],
  [16, 4, 27, 0],
  [18, 4, 31, 0],
  [22, 2, 38, 2],
  [22, 3, 36, 2],
  [26, 4, 43, 1],
];

/** 버전 2~10의 정렬 무늬 가운데 자리(버전 1은 없다) */
const ALIGNMENT: number[][] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

const dataCapacity = ([, short, size, long]: (typeof BLOCKS)[number]) =>
  short * size + long * (size + 1);

/** GF(2^8, 0x11D) 곱 */
function multiply(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** 리드 솔로몬 생성 다항식(차수 degree)의 계수 */
function divisorOf(degree: number) {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = multiply(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = multiply(root, 2);
  }
  return result;
}

/** 데이터를 생성 다항식으로 나눈 나머지(오류 정정 코드워드) */
function remainderOf(data: number[], divisor: number[]) {
  const result = new Array<number>(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift()!;
    result.push(0);
    divisor.forEach((coefficient, i) => {
      result[i] ^= multiply(coefficient, factor);
    });
  }
  return result;
}

/** 글자를 담는 가장 작은 버전의 코드워드 열(데이터와 오류 정정을 섞은 것) */
function codewordsOf(bytes: Uint8Array) {
  const version =
    BLOCKS.findIndex(
      (block, i) =>
        // 머리: 모드 4비트 + 길이(버전 9까지 8비트, 10부터 16비트)
        bytes.length <= dataCapacity(block) - (i + 1 < 10 ? 2 : 3),
    ) + 1;
  if (version === 0) throw new Error('QR에 담기에 너무 긴 글자예요');
  const block = BLOCKS[version - 1];
  const capacity = dataCapacity(block);

  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) push(byte, 8);
  push(0, Math.min(4, capacity * 8 - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8)
    data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11)
    data.push(pad);

  const [ecLength, short, size, long] = block;
  const divisor = divisorOf(ecLength);
  const blocks: { data: number[]; ec: number[] }[] = [];
  for (let i = 0, at = 0; i < short + long; i++) {
    const length = size + (i < short ? 0 : 1);
    const part = data.slice(at, at + length);
    at += length;
    blocks.push({ data: part, ec: remainderOf(part, divisor) });
  }
  const result: number[] = [];
  for (let i = 0; i <= size; i++)
    for (const part of blocks)
      if (i < part.data.length) result.push(part.data[i]);
  for (let i = 0; i < ecLength; i++)
    for (const part of blocks) result.push(part.ec[i]);
  return { version, codewords: result };
}

/** 마스크 무늬 여덟 */
const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** 마스크 벌점(표준의 네 규칙). 낮을수록 읽기 쉽다 */
function penaltyOf(modules: boolean[][]) {
  const size = modules.length;
  let penalty = 0;
  const lines = [
    ...modules,
    ...modules.map((_, x) => modules.map((row) => row[x])),
  ];
  for (const line of lines) {
    // 같은 색이 다섯 칸 이상 이어짐
    for (let i = 0, run = 1; i < size; i++, run++) {
      if (i + 1 < size && line[i + 1] === line[i]) continue;
      if (run >= 5) penalty += run - 2;
      run = 0;
    }
    // 위치 찾기 무늬와 닮은 1011101에 흰 네 칸이 붙음
    const text = line.map((dark) => (dark ? '1' : '0')).join('');
    for (const pattern of ['10111010000', '00001011101'])
      for (let at = text.indexOf(pattern); at >= 0;) {
        penalty += 40;
        at = text.indexOf(pattern, at + 1);
      }
  }
  // 같은 색 2 x 2
  for (let y = 0; y + 1 < size; y++)
    for (let x = 0; x + 1 < size; x++) {
      const dark = modules[y][x];
      if (
        dark === modules[y][x + 1] &&
        dark === modules[y + 1][x] &&
        dark === modules[y + 1][x + 1]
      )
        penalty += 3;
    }
  // 검은 칸의 비율이 절반에서 멀어짐
  const dark = modules.flat().filter(Boolean).length;
  const total = size * size;
  penalty += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return penalty;
}

/** 글자의 QR 칸(행마다 true가 검은 칸). 조용한 여백은 들어 있지 않다 */
export function qrModules(text: string): boolean[][] {
  const { version, codewords } = codewordsOf(new TextEncoder().encode(text));
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  const reserved = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  const set = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark;
    reserved[y][x] = true;
  };

  // 타이밍 무늬
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // 위치 찾기 무늬 셋(둘레 흰 줄 포함)
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, distance !== 2 && distance !== 4);
      }
  // 정렬 무늬(위치 찾기 무늬와 겹치는 세 귀퉁이는 뺀다)
  const centers = ALIGNMENT[version - 1];
  const last = centers.length - 1;
  centers.forEach((cy, i) =>
    centers.forEach((cx, j) => {
      if ((i === 0 && (j === 0 || j === last)) || (i === last && j === 0))
        return;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }),
  );
  // 형식 정보(오류 정정 M = 00, 마스크 번호): BCH(15, 5)
  const drawFormat = (mask: number) => {
    let rest = mask;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  // 버전 정보(버전 7부터): BCH(18, 6)
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  // 코드워드를 오른쪽 아래부터 두 칸 너비로 오르내리며 놓는다(타이밍 무늬 열은 건너뛴다)
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - step : step;
        if (reserved[y][x] || index >= codewords.length * 8) continue;
        modules[y][x] =
          ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
        index++;
      }
  }

  const apply = (mask: number) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (!reserved[y][x] && MASKS[mask](x, y))
          modules[y][x] = !modules[y][x];
  };
  let best = 0;
  let lowest = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    apply(mask);
    drawFormat(mask);
    const penalty = penaltyOf(modules);
    if (penalty < lowest) {
      lowest = penalty;
      best = mask;
    }
    // 같은 마스크를 한 번 더 걸면 원래대로 돌아온다
    apply(mask);
  }
  apply(best);
  drawFormat(best);
  return modules;
}

/** SVG path의 d: 검은 칸마다 1 x 1 사각형. margin은 둘레에 비워 둘 칸 수(조용한 여백) */
export function qrPath(modules: boolean[][], margin = 0) {
  let d = '';
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) d += `M${x + margin} ${y + margin}h1v1h-1z`;
    }),
  );
  return d;
}
