"use client";

import { useEffect, useState } from "react";

export function usePersistedFlag(key: string, defaultValue: boolean): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === "0") setValue(false);
      if (raw === "1") setValue(true);
    } catch {
      /* ignore */
    }
  }, [key]);

  const update = (v: boolean) => {
    setValue(v);
    try {
      localStorage.setItem(key, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  return [value, update];
}