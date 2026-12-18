/**
 * Osservazione del layout. Gli osservatori restano attivi solo finché esistono elementi tracciati
 * (selezione, A/B) e vengono rimossi da `stop()`. Le notifiche sono coalescenti (un rAF per frame).
 */
export class LayoutWatcher {
  private raf = 0;
  private readonly tracked = new Set<Element>();
  private readonly docs = new Map<Document, () => void>();
  private ro: ResizeObserver | null = null;
  private mo: MutationObserver | null = null;
  private started = false;

  constructor(
    private readonly onChange: () => void,
    private readonly host: Element,
  ) {}

  private readonly schedule = (): void => {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.onChange();
    });
  };

  start(): void {
    if (this.started) return;
    this.started = true;
    window.addEventListener('scroll', this.schedule, { capture: true, passive: true });
    window.addEventListener('resize', this.schedule, { passive: true });
    window.visualViewport?.addEventListener('resize', this.schedule, { passive: true });
    window.visualViewport?.addEventListener('scroll', this.schedule, { passive: true });
  }

  /** Aggiorna l'insieme di elementi di cui seguire dimensioni e mutazioni del DOM. */
  track(elements: Array<Element | null>): void {
    const next = new Set<Element>();
    for (const el of elements) if (el && el.isConnected) next.add(el);

    for (const el of this.tracked) {
      if (!next.has(el)) this.ro?.unobserve(el);
    }
    for (const el of next) {
      if (!this.tracked.has(el)) {
        this.ro ??= new ResizeObserver(this.schedule);
        this.ro.observe(el);
      }
    }
    this.tracked.clear();
    for (const el of next) this.tracked.add(el);

    if (this.tracked.size === 0) {
      this.disconnectMutations();
      return;
    }
    this.mo ??= new MutationObserver((records) => {
      if (records.every((r) => r.target === this.host)) return;
      this.schedule();
    });
    const needed = new Set<Document>([document]);
    for (const el of this.tracked) needed.add(el.ownerDocument);
    for (const doc of needed) {
      if (this.docs.has(doc)) continue;
      this.mo.observe(doc.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
      if (doc !== document) {
        const win = doc.defaultView;
        win?.addEventListener('scroll', this.schedule, { capture: true, passive: true });
        this.docs.set(doc, () => win?.removeEventListener('scroll', this.schedule, true));
      } else {
        this.docs.set(doc, () => undefined);
      }
    }
    // Nota: un MutationObserver non permette di smettere di osservare un singolo target; se un
    // iframe sparisce basta il prossimo disconnect completo.
  }

  private disconnectMutations(): void {
    this.mo?.disconnect();
    this.mo = null;
    for (const off of this.docs.values()) off();
    this.docs.clear();
  }

  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.started) {
      window.removeEventListener('scroll', this.schedule, true);
      window.removeEventListener('resize', this.schedule);
      window.visualViewport?.removeEventListener('resize', this.schedule);
      window.visualViewport?.removeEventListener('scroll', this.schedule);
    }
    this.started = false;
    this.ro?.disconnect();
    this.ro = null;
    this.tracked.clear();
    this.disconnectMutations();
  }
}
