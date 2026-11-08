"use client";

import { useEffect } from "react";
import { useThemeMode } from "../model/store";

/** 저장한 모드를 읽고, 모드를 문서 루트의 .dk로 옮긴다. 시스템 모드면 OS 설정이 바뀔 때도 따라간다. */
export function ThemeModeSync() {
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const { mode } = useThemeMode.getState();
      document.documentElement.classList.toggle("dk", mode === "dark" || (mode === "system" && media.matches));
    };
    const unsubscribe = useThemeMode.subscribe(apply);
    media.addEventListener("change", apply);
    void useThemeMode.persist.rehydrate().then(apply);
    return () => {
      unsubscribe();
      media.removeEventListener("change", apply);
    };
  }, []);
  return null;
}
