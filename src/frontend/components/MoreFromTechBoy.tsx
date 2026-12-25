import { useEffect, useRef, useState } from 'react';
import { aquaIdentity } from '../../shared/identity';

export interface TechBoyProduct {
  id: string;
  name: string;
  description: string;
  status: 'upcoming' | 'released';
  visible: boolean;
  logoUrl?: string;
  productUrl?: string;
  installUrl?: string;
}

/**
 * Local-only TechBoy product catalog.
 * Upcoming items must only contain explicitly approved public placeholder copy.
 */
export const TECHBOY_PRODUCTS: readonly TechBoyProduct[] = [
  {
    id: 'upcoming-tool',
    name: 'New Tool',
    description: 'Something new is in the works.',
    status: 'upcoming',
    visible: true,
  },
];

const PRODUCTS_URL = aquaIdentity.products;
const STORAGE_KEY = 'aqua.moreFromTechBoy.v1';
const INTRO_DELAY_MS = 800;
const INTRO_HOLD_MS = 8000;
const INTRO_MAX_COUNT = 3;
const INTRO_COOLDOWN_MS = 24 * 60 * 60 * 1000;

interface StoredState {
  introCount: number;
  lastIntroAt: number;
  autoDisabled: boolean;
  manualExpanded?: boolean;
}

function readState(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { introCount: 0, lastIntroAt: 0, autoDisabled: false };
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      introCount: typeof parsed.introCount === 'number' ? parsed.introCount : 0,
      lastIntroAt: typeof parsed.lastIntroAt === 'number' ? parsed.lastIntroAt : 0,
      autoDisabled: Boolean(parsed.autoDisabled),
      manualExpanded: typeof parsed.manualExpanded === 'boolean' ? parsed.manualExpanded : undefined,
    };
  } catch {
    return { introCount: 0, lastIntroAt: 0, autoDisabled: false };
  }
}

function writeState(next: StoredState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors (private browsing / quota).
  }
}

export function MoreFromTechBoy({ enabled }: { enabled: boolean }) {
  const initial = useRef<StoredState>(readState());
  const [expanded, setExpanded] = useState<boolean>(
    () => initial.current.manualExpanded === true,
  );
  const [highlighted, setHighlighted] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const interactingRef = useRef(false);
  const sessionIntroDoneRef = useRef(false);
  const enterTimerRef = useRef<number>(0);
  const collapseTimerRef = useRef<number>(0);
  const stateRef = useRef<StoredState>(initial.current);

  const clearTimers = () => {
    if (enterTimerRef.current) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = 0;
    }
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = 0;
    }
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!enabled) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver !== 'function') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (!entry.isIntersecting) {
          if (enterTimerRef.current) {
            window.clearTimeout(enterTimerRef.current);
            enterTimerRef.current = 0;
          }
          setHighlighted(false);
          return;
        }

        if (!reducedMotion) {
          setHighlighted(true);
        }

        const st = stateRef.current;
        const canIntro =
          !reducedMotion &&
          !st.autoDisabled &&
          !sessionIntroDoneRef.current &&
          st.introCount < INTRO_MAX_COUNT &&
          Date.now() - st.lastIntroAt >= INTRO_COOLDOWN_MS &&
          !interactingRef.current;

        if (!canIntro || enterTimerRef.current) return;

        enterTimerRef.current = window.setTimeout(() => {
          enterTimerRef.current = 0;
          if (interactingRef.current || stateRef.current.autoDisabled) return;

          sessionIntroDoneRef.current = true;
          const next: StoredState = {
            ...stateRef.current,
            introCount: stateRef.current.introCount + 1,
            lastIntroAt: Date.now(),
          };
          stateRef.current = next;
          writeState(next);
          setExpanded(true);

          collapseTimerRef.current = window.setTimeout(() => {
            collapseTimerRef.current = 0;
            if (interactingRef.current || stateRef.current.autoDisabled) return;
            setExpanded(false);
          }, INTRO_HOLD_MS);
        }, INTRO_DELAY_MS);
      },
      { threshold: 0.45 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      clearTimers();
    };
  }, [enabled]);

  const handleToggle = () => {
    clearTimers();
    setExpanded((prev) => {
      const nextExpanded = !prev;
      const next: StoredState = {
        ...stateRef.current,
        autoDisabled: true,
        manualExpanded: nextExpanded,
      };
      stateRef.current = next;
      writeState(next);
      return nextExpanded;
    });
  };

  const visibleProducts = TECHBOY_PRODUCTS.filter((p) => p.visible);

  return (
    <section
      ref={sectionRef}
      className={`techboy-discovery${expanded ? ' is-expanded' : ''}${highlighted ? ' is-highlighted' : ''}`}
      aria-label="More from TechBoy"
      onMouseEnter={() => {
        interactingRef.current = true;
        if (collapseTimerRef.current) {
          window.clearTimeout(collapseTimerRef.current);
          collapseTimerRef.current = 0;
        }
      }}
      onMouseLeave={() => {
        interactingRef.current = false;
      }}
      onFocus={() => {
        interactingRef.current = true;
        if (collapseTimerRef.current) {
          window.clearTimeout(collapseTimerRef.current);
          collapseTimerRef.current = 0;
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          interactingRef.current = false;
        }
      }}
    >
      <div className="techboy-discovery-head">
        <button
          type="button"
          className="techboy-discovery-toggle"
          aria-expanded={expanded}
          aria-controls="techboy-discovery-panel"
          onClick={handleToggle}
        >
          <span className="techboy-discovery-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </span>
          <span className="techboy-discovery-copy">
            <strong>More from TechBoy</strong>
            <span>Discover more tools from TechBoy.</span>
          </span>
        </button>

        <div className="techboy-discovery-actions">
          <a
            href={PRODUCTS_URL}
            target="_blank"
            rel="noreferrer"
            className="techboy-discovery-explore"
            onClick={(e) => e.stopPropagation()}
          >
            Explore all
          </a>
          <button
            type="button"
            className="techboy-discovery-chevron"
            aria-label={expanded ? 'Collapse More from TechBoy' : 'Expand More from TechBoy'}
            aria-expanded={expanded}
            aria-controls="techboy-discovery-panel"
            onClick={handleToggle}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      {expanded && (
        <div id="techboy-discovery-panel" className="techboy-discovery-panel">
          <div className="techboy-discovery-grid">
            {visibleProducts.map((product) => (
              <div key={product.id} className="techboy-product-card">
                <span className="techboy-product-icon" aria-hidden="true">
                  {product.logoUrl ? (
                    <img src={product.logoUrl} alt="" width="24" height="24" />
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m7.5 4.27 9 5.15" />
                      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                      <path d="m3.3 7 8.7 5 8.7-5" />
                      <path d="M12 22V12" />
                    </svg>
                  )}
                </span>
                <div className="techboy-product-info">
                  <div className="techboy-product-title-row">
                    <strong>{product.name}</strong>
                    {product.status === 'upcoming' && (
                      <span className="techboy-product-badge">Coming Soon</span>
                    )}
                  </div>
                  <p>{product.description}</p>
                </div>
                {product.status === 'upcoming' && (
                  <div className="techboy-product-tags" aria-hidden="true">
                    <span>✓ Free &amp; Ad-free</span>
                    <span>✓ Privacy-first</span>
                    <span>✓ Built with purpose</span>
                  </div>
                )}
                {product.status === 'released' && product.productUrl && (
                  <a
                    href={product.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="techboy-discovery-explore"
                  >
                    Open
                  </a>
                )}
              </div>
            ))}
          </div>
          <p className="techboy-discovery-footnote">
            <span aria-hidden="true">&lt;/&gt;</span> Independent tools. Free. Privacy-first. Built with purpose.
          </p>
        </div>
      )}
    </section>
  );
}
