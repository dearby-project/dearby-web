import stylistic from '@stylistic/eslint-plugin';
import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

// FSD 계층(아래부터). 각 계층은 자기보다 위 계층을 import하지 않는다. src/app(Next 경로)은 맨 위라 제한이 없다.
const layers = ['shared', 'entities', 'features', 'widgets', 'views', 'app'];
const layerRules = layers.slice(0, -1).map((layer, i) => {
  const upper = layers.slice(i + 1);
  return {
    files: [`src/${layer}/**`],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: upper.map((u) => `@/${u}/**`), message: `${layer}는 위 계층(${upper.join('·')})을 참조하지 않아요.` }] },
      ],
    },
  };
});

// 따옴표는 디자인 시스템과 같다: 문자열은 작은따옴표(이스케이프를 피할 때만 큰따옴표), JSX 속성은 큰따옴표
const quotes = {
  plugins: { '@stylistic': stylistic },
  rules: {
    '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
    '@stylistic/jsx-quotes': ['error', 'prefer-double'],
  },
};

// eslint-config-next가 .next·out·build·next-env.d.ts를 이미 뺀다
export default defineConfig([...nextVitals, ...nextTs, ...layerRules, quotes]);
