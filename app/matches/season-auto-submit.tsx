"use client";

import { useEffect, useRef } from "react";

export default function SeasonAutoSubmit() {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const select = form.querySelector<HTMLSelectElement>('select[name="season"]');
    if (!select) return;
    const onChange = () => form.submit();
    select.addEventListener("change", onChange);
    return () => select.removeEventListener("change", onChange);
  }, []);

  return <input ref={ref} type="hidden" />;
}
