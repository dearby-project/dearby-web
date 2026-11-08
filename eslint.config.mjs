import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next가 .next·out·build·next-env.d.ts를 이미 뺀다
export default defineConfig([...nextVitals, ...nextTs]);
