import { useEffect, useRef } from 'react';
import { attachPicker } from '../../content/picker';
import type { Mode } from '../../shared/types';

/**
 * Superficie trasparente che cattura il puntatore solo mentre una modalità di selezione/misura è attiva.
 * Quando lo strumento è inattivo questo componente non viene renderizzato.
 */
export function Surface({ host, mode }: { host: Element; mode: Mode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return attachPicker(el, host);
  }, [host]);
  return <div ref={ref} className={`pt-surface mode-${mode}`} />;
}
