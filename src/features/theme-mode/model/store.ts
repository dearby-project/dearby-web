import { create } from "zustand";
import { persist } from "zustand/middleware";
import { THEME_MODE_KEY } from "../config";

export type ThemeMode = "system" | "light" | "dark";

type ThemeModeState = { mode: ThemeMode; setMode: (mode: ThemeMode) => void };

/**
 * 화면 모드(시스템·라이트·다크). localStorage에 저장한다.
 * 서버가 그린 화면과 첫 그림이 어긋나지 않게 저장값은 마운트한 뒤(ThemeModeSync) 읽는다.
 */
export const useThemeMode = create<ThemeModeState>()(
  persist((set) => ({ mode: "system", setMode: (mode) => set({ mode }) }), {
    name: THEME_MODE_KEY,
    skipHydration: true,
  }),
);
