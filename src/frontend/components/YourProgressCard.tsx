import React, { useEffect, useMemo, useRef, useState } from 'react';

export type ProgressTab = 'dashboard' | 'achievements' | 'roadmap';

export interface ProgressAchievementRecord {
  id: string;
  category: 'solution-milestone' | 'streak-milestone';
  threshold: number;
  state: string;
  earnedAt: number;
  completedAt?: number;
  baseline?: boolean;
}

export interface YourProgressCardProps {
  snapshot?: { solved: number; longestStreak: number; currentStreak: number; easy?: number; medium?: number; hard?: number };
  activity?: Record<string, number>;
  records?: ProgressAchievementRecord[];
  next?: { solution: number; streak: number };
  branch?: string;
  repository?: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onHide: () => void;
  onOpenShare?: () => void;
  defaultTab?: ProgressTab;
  showNewBadge?: boolean;
}

const DEFAULT_ROADMAP_TOPICS = [
  { id: 'arrays', label: 'Arrays & Hashing', target: 15 },
  { id: 'two-pointers', label: 'Two Pointers & Sliding Window', target: 12 },
  { id: 'stack-queue', label: 'Stack & Queue', target: 10 },
  { id: 'binary-search', label: 'Binary Search', target: 10 },
  { id: 'linked-list', label: 'Linked List', target: 10 },
  { id: 'trees', label: 'Trees & Graphs', target: 18 },
  { id: 'dp', label: 'Dynamic Programming', target: 20 },
];

export const INTRODUCTORY_CODING_DAYS_THRESHOLD = 3;

export function YourProgressCard({
  snapshot,
  records = [],
  next,
  collapsed,
  onToggleCollapse,
  onHide,
  onOpenShare,
  defaultTab = 'dashboard',
  showNewBadge = false,
  activity = {},
}: YourProgressCardProps) {
  const [tab, setTab] = useState<ProgressTab>(defaultTab);
  const [showAllLocked, setShowAllLocked] = useState(false);

  const solved = snapshot?.solved ?? 0;
  const currentStreak = snapshot?.currentStreak ?? 0;
  const bestStreak = snapshot?.longestStreak ?? 0;
  const easy = snapshot?.easy ?? 0;
  const medium = snapshot?.medium ?? 0;
  const hard = snapshot?.hard ?? 0;
  const unclassified = Math.max(0, solved - (easy + medium + hard));
  const diffTotal = easy + medium + hard + unclassified;
  const easyPct = diffTotal > 0 ? Math.round((easy / diffTotal) * 100) : 0;
  const mediumPct = diffTotal > 0 ? Math.round((medium / diffTotal) * 100) : 0;
  const hardPct = diffTotal > 0 ? Math.round((hard / diffTotal) * 100) : 0;
  const unclassifiedPct = diffTotal > 0 && unclassified > 0 ? Math.max(0, 100 - easyPct - mediumPct - hardPct) : 0;
  const ringBg = diffTotal > 0
    ? `conic-gradient(#22c55e 0% ${easyPct}%, #f59e0b ${easyPct}% ${easyPct + mediumPct}%, #ef4444 ${easyPct + mediumPct}% ${easyPct + mediumPct + hardPct}%, #94a3b8 ${easyPct + mediumPct + hardPct}% 100%)`
    : 'conic-gradient(rgba(148,163,184,0.28) 0% 100%)';

  const earnedRecords = useMemo(
    () => records.filter((r) => r.state === 'earned' || r.earnedAt > 0),
    [records],
  );

  const nextSolutionTarget = next?.solution || 10;
  const nextStreakTarget = next?.streak || 7;
  const solutionPct = Math.min(100, Math.round((solved / Math.max(1, nextSolutionTarget)) * 100));
  const streakPct = Math.min(100, Math.round((currentStreak / Math.max(1, nextStreakTarget)) * 100));

  const lockedMilestones = useMemo(() => {
    const thresholds = [
      { id: 'sol-10', label: '10 Problems Solved', kind: 'solution', target: 10 },
      { id: 'sol-25', label: '25 Problems Solved', kind: 'solution', target: 25 },
      { id: 'sol-50', label: '50 Problems Solved', kind: 'solution', target: 50 },
      { id: 'sol-100', label: '100 Problems Solved', kind: 'solution', target: 100 },
      { id: 'str-7', label: '7-Day Streak', kind: 'streak', target: 7 },
      { id: 'str-30', label: '30-Day Streak', kind: 'streak', target: 30 },
    ];
    return thresholds.filter((item) => {
      if (item.kind === 'solution') return solved < item.target;
      return bestStreak < item.target;
    });
  }, [solved, bestStreak]);

  const visibleLocked = showAllLocked ? lockedMilestones : lockedMilestones.slice(0, 3);

  const currentYear = new Date().getFullYear();
  const activityYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    Object.keys(activity).forEach((key) => {
      const year = Number(key.slice(0, 4));
      if (Number.isInteger(year) && year >= 1970 && year <= 9999) years.add(year);
    });
    return [...years].sort((a, b) => b - a);
  }, [activity, currentYear]);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [activityRange, setActivityRange] = useState<'year' | '6m' | '3m'>('year');
  const [hoveredCell, setHoveredCell] = useState<{ date: string; count: number; level: number; x: number; y: number } | null>(null);

  const dateRange = useMemo(() => {
    const end = new Date(Date.UTC(selectedYear, 11, 31));
    const start = activityRange === 'year'
      ? new Date(Date.UTC(selectedYear, 0, 1))
      : new Date(Date.UTC(selectedYear, 11, 31 - (activityRange === '6m' ? 182 : 91)));
    // Monday-first grid: pad only the leading/trailing cells, never activity.
    const leading = (start.getUTCDay() + 6) % 7;
    const trailing = (7 - ((leading + Math.floor((end.getTime() - start.getTime()) / 86400000) + 1) % 7)) % 7;
    const cells: Array<{ id: string; date?: string; level: number; count: number }> = [];
    for (let i = 0; i < leading; i++) cells.push({ id: `empty-start-${i}`, level: 0, count: 0 });
    for (let time = start.getTime(); time <= end.getTime(); time += 86400000) {
      const date = new Date(time).toISOString().slice(0, 10);
      const count = activity[date] || 0;
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
      cells.push({ id: date, date, level, count });
    }
    for (let i = 0; i < trailing; i++) cells.push({ id: `empty-end-${i}`, level: 0, count: 0 });
    return cells;
  }, [activity, activityRange, selectedYear]);
  const monthLabels = useMemo(() => {
    const labels: string[] = [];
    const seen = new Set<number>();
    for (const cell of dateRange) if (cell.date) {
      const month = Number(cell.date.slice(5, 7));
      if (!seen.has(month)) { seen.add(month); labels.push(new Date(Date.UTC(selectedYear, month - 1, 1)).toLocaleString('en', { month: 'short', timeZone: 'UTC' })); }
    }
    return labels;
  }, [dateRange, selectedYear]);

  // Build a real seven-row GitHub-style calendar from recorded solve dates.
  const heatmapCells = useMemo(() => {
    return dateRange;
  }, [dateRange]);

  const heatmapGridRef = useRef<HTMLDivElement>(null);
  const userScrolledHeatmapRef = useRef(false);

  // Reset the scroll-to-latest flag when the user switches year or range.
  useEffect(() => {
    userScrolledHeatmapRef.current = false;
  }, [selectedYear, activityRange]);

  // By default keep the present date (rightmost end) in view, unless the
  // user has manually scrolled the heatmap.
  useEffect(() => {
    if (tab !== 'dashboard' || userScrolledHeatmapRef.current) return;
    const grid = heatmapGridRef.current;
    if (!grid) return;
    const frame = window.requestAnimationFrame(() => {
      if (!userScrolledHeatmapRef.current) {
        grid.scrollLeft = grid.scrollWidth;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [tab, activityRange, selectedYear, heatmapCells.length]);

  // Attach a non-passive wheel listener so vertical mouse-wheel scrolling
  // over the heatmap smoothly scrolls horizontally without browser warnings.
  useEffect(() => {
    const el = heatmapGridRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      userScrolledHeatmapRef.current = true;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const next = el.scrollLeft + e.deltaY;
        const atLeft = el.scrollLeft <= 0 && e.deltaY < 0;
        const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
        if (!atLeft && !atRight) {
          e.preventDefault();
          el.scrollLeft = next;
        }
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [tab, selectedYear, activityRange]);

  return (
    <section id="progress" className="card aqua-progress-card" tabIndex={-1}>
      <div className="card-head">
        <div className="card-head-left">
          <span className="card-icon-badge aqua-progress-badge-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
          </span>
          <div>
            <h2>Your Progress</h2>
            <p className="card-sub">Every problem is a step forward. Track, achieve, and grow with Aqua.</p>
          </div>
        </div>
        <div className="aqua-progress-head-actions">
          {showNewBadge && <span className="aqua-progress-new-pill">New</span>}
        </div>
      </div>

      {(
        <>
          <div className="aqua-inner-tabs" role="tablist" aria-label="Your Progress views">
            <button type="button" role="tab" aria-selected={tab === 'dashboard'} className={`aqua-inner-tab${tab === 'dashboard' ? ' is-active' : ''}`} onClick={() => setTab('dashboard')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M11.47 3.84a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.06l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 0 0 1.061 1.06l8.69-8.69Z" />
                <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
              </svg>
              <span>Dashboard</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'achievements'} className={`aqua-inner-tab${tab === 'achievements' ? ' is-active' : ''}`} onClick={() => setTab('achievements')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="#facc15" aria-hidden="true">
                <path d="M5 3h14a1 1 0 0 1 1 1v2a4 4 0 0 1-3 3.87A6.01 6.01 0 0 1 13 14.9V18h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.1a6.01 6.01 0 0 1-4-5.03A4 4 0 0 1 4 6V4a1 1 0 0 1 1-1Zm1 3a2 2 0 0 0 1.15 1.81A6 6 0 0 1 7 7V6H6Zm12 0h-1v1c0 .27-.02.54-.05.81A2 2 0 0 0 18 6Z" />
              </svg>
              <span>Achievements &amp; Badges</span>
            </button>
          </div>

          {tab === 'dashboard' && (
            <div className="aqua-progress-panel">
              <div className="aqua-progress-kpi-grid">
                <div className="aqua-kpi-card">
                  <span className="aqua-kpi-icon is-cyan" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                  </span>
                  <div>
                    <strong className="aqua-kpi-value">{solved}</strong>
                    <span className="aqua-kpi-label">Problems Solved</span>
                  </div>
                </div>
                <div className="aqua-kpi-card">
                  <span className="aqua-kpi-icon is-amber" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                    </svg>
                  </span>
                  <div>
                    <strong className="aqua-kpi-value">{currentStreak} {currentStreak === 1 ? 'day' : 'days'}</strong>
                    <span className="aqua-kpi-label">Current Streak</span>
                  </div>
                </div>
                <div className="aqua-kpi-card">
                  <span className="aqua-kpi-icon is-gold" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M5 3h14a1 1 0 0 1 1 1v2a4 4 0 0 1-3 3.87A6.01 6.01 0 0 1 13 14.9V18h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.1a6.01 6.01 0 0 1-4-5.03A4 4 0 0 1 4 6V4a1 1 0 0 1 1-1Zm1 3a2 2 0 0 0 1.15 1.81A6 6 0 0 1 7 7V6H6Zm12 0h-1v1c0 .27-.02.54-.05.81A2 2 0 0 0 18 6Z" />
                    </svg>
                  </span>
                  <div>
                    <strong className="aqua-kpi-value">{bestStreak} {bestStreak === 1 ? 'day' : 'days'}</strong>
                    <span className="aqua-kpi-label">Best Streak</span>
                  </div>
                </div>
              </div>

              <div className="aqua-progress-box">
                <div className="aqua-progress-box-head">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Coding Activity</span>
                  </strong>
                  <div className="aqua-activity-controls">
                    <div className="aqua-year-dropdown">
                      <button
                        type="button"
                        className="aqua-year-trigger"
                        aria-haspopup="listbox"
                        aria-expanded={yearMenuOpen}
                        onClick={() => setYearMenuOpen((o) => !o)}
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="18" rx="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span>{selectedYear}</span>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: yearMenuOpen ? 'rotate(180deg)' : undefined, transition: 'transform 160ms ease' }} aria-hidden="true">
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                      {yearMenuOpen && (
                        <div className="aqua-year-menu" role="listbox" aria-label="Select year">
                          {activityYears.map((yr) => (
                            <button
                              key={yr}
                              type="button"
                              role="option"
                              aria-selected={yr === selectedYear}
                              className={`aqua-year-option${yr === selectedYear ? ' is-active' : ''}`}
                              onClick={() => { setSelectedYear(yr); setYearMenuOpen(false); }}
                            >
                              <span>{yr}</span>
                              {yr === selectedYear && (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="aqua-range-pills" role="group" aria-label="Activity range">
                      {(['year', '6m', '3m'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          className={`aqua-range-pill${activityRange === r ? ' is-active' : ''}`}
                          onClick={() => setActivityRange(r)}
                        >
                          {r === 'year' ? 'Year' : r.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="aqua-heatmap-wrap">
                  <div className="aqua-heatmap-weekdays" aria-hidden="true">
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                    <span>Sat</span>
                    <span>Sun</span>
                  </div>
                  <div className="aqua-heatmap-main">
                    <div
                      ref={heatmapGridRef}
                      className="aqua-heatmap-grid is-seven-rows"
                      aria-label={`Coding activity heatmap for ${selectedYear}`}
                      tabIndex={0}
                      onPointerDown={() => {
                        userScrolledHeatmapRef.current = true;
                      }}
                    >
                      {heatmapCells.map((cell) => (
                        <span
                          key={cell.id}
                          className={`aqua-heatmap-cell level-${cell.level}`}
                          aria-label={cell.date ? `${cell.date}: ${cell.count} solved` : undefined}
                          onMouseEnter={(e) => {
                            if (!cell.date) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              date: cell.date,
                              count: cell.count,
                              level: cell.level,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredCell(null)}
                          onFocus={(e) => {
                            if (!cell.date) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              date: cell.date,
                              count: cell.count,
                              level: cell.level,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onClick={(e) => {
                            if (!cell.date) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              date: cell.date,
                              count: cell.count,
                              level: cell.level,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onBlur={() => setHoveredCell(null)}
                        />
                      ))}
                    </div>
                    {hoveredCell && (() => {
                      const d = new Date(`${hoveredCell.date}T00:00:00`);
                      const labelDate = Number.isNaN(d.getTime())
                        ? hoveredCell.date
                        : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
                      const countLabel = hoveredCell.count === 1
                        ? '1 problem solved'
                        : hoveredCell.count > 1
                          ? `${hoveredCell.count} problems solved`
                          : 'No problems solved';
                      return (
                        <div
                          className="aqua-heatmap-tooltip"
                          role="tooltip"
                          style={{ left: `${hoveredCell.x}px`, top: `${hoveredCell.y - 8}px` }}
                        >
                          <span className={`aqua-heatmap-tooltip-dot level-${hoveredCell.level}`} aria-hidden="true" />
                          <span>{labelDate}</span>
                          <span className="aqua-heatmap-tooltip-sep" aria-hidden="true">·</span>
                          <strong>{countLabel}</strong>
                        </div>
                      );
                    })()}
                    <div className="aqua-heatmap-months" aria-hidden="true">
                      {monthLabels.map((m) => <span key={m}>{m}</span>)}
                    </div>
                  </div>
                </div>
                <div className="aqua-heatmap-footer">
                  <span className="aqua-progress-note" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <span>Daily activity is synced from your linked repository.</span>
                  </span>
                  <span className="aqua-heatmap-legend" aria-hidden="true">
                    <span>Less</span>
                    <i className="level-1" />
                    <i className="level-2" />
                    <i className="level-3" />
                    <i className="level-4" />
                    <span>More</span>
                  </span>
                </div>
              </div>

              <div className="aqua-progress-box">
                <div className="aqua-progress-box-head">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#38bdf8" aria-hidden="true">
                      <rect x="4" y="13" width="4" height="8" rx="1.5" />
                      <rect x="10" y="8" width="4" height="13" rx="1.5" />
                      <rect x="16" y="3" width="4" height="18" rx="1.5" />
                    </svg>
                    <span>Difficulty Breakdown</span>
                  </strong>
                  {onOpenShare && (
                    <button type="button" className="aqua-share-pill-btn" onClick={onOpenShare}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="18" cy="5" r="3" />
                        <circle cx="6" cy="12" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </svg>
                      <span>Share Progress</span>
                    </button>
                  )}
                </div>
                <div className="aqua-breakdown-empty">
                  <div className="aqua-donut-ring" style={{ background: ringBg, border: 'none', padding: '8px' }} aria-label={`Easy ${easy}, Medium ${medium}, Hard ${hard}${unclassified > 0 ? `, Unclassified ${unclassified}` : ''}`}>
                    <div style={{ width: '100%', height: '100%', borderRadius: '9999px', display: 'grid', placeItems: 'center', background: 'var(--aqua-repo-tree-bg, #101827)', color: '#f8fafc' }}>
                      <div style={{ textAlign: 'center' }}>
                        <strong style={{ color: '#f8fafc' }}>{solved}</strong>
                        <span style={{ color: '#94a3b8' }}>Solved</span>
                      </div>
                    </div>
                  </div>
                  <div className="aqua-breakdown-sep" aria-hidden="true" />
                  <div className="aqua-breakdown-legend" style={{ display: 'flex', flexDirection: 'column', gap: '7px', flex: 1, minWidth: 0 }}>
                    {[
                      { label: 'Easy', count: easy, pct: easyPct, color: '#22c55e' },
                      { label: 'Medium', count: medium, pct: mediumPct, color: '#f59e0b' },
                      { label: 'Hard', count: hard, pct: hardPct, color: '#ef4444' },
                      ...(unclassified > 0 ? [{ label: 'Unclassified', count: unclassified, pct: unclassifiedPct, color: '#94a3b8' }] : []),
                    ].map((row) => (
                      <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', gap: '8px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ width: '9px', height: '9px', borderRadius: '9999px', background: row.color, flexShrink: 0 }} aria-hidden="true" />
                          <span>{row.label}</span>
                        </span>
                        <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {row.count} <span className="aqua-progress-muted">({row.pct}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div className="aqua-progress-panel">
              <div className="aqua-progress-box">
                <div className="aqua-progress-box-head">
                  <strong>Next Achievable Milestones</strong>
                  {onOpenShare && (
                    <button type="button" className="aqua-progress-link-btn" onClick={onOpenShare}>
                      Share Card →
                    </button>
                  )}
                </div>
                <div className="aqua-milestone-row">
                  <div className="aqua-milestone-meta">
                    <span>{nextSolutionTarget} Problems Solved</span>
                    <strong>{solved} / {nextSolutionTarget}</strong>
                  </div>
                  <div className="aqua-meter"><span style={{ width: `${solutionPct}%` }} /></div>
                </div>
                <div className="aqua-milestone-row" style={{ marginTop: '10px' }}>
                  <div className="aqua-milestone-meta">
                    <span>{nextStreakTarget}-Day Streak</span>
                    <strong>{currentStreak} / {nextStreakTarget}</strong>
                  </div>
                  <div className="aqua-meter is-amber"><span style={{ width: `${streakPct}%` }} /></div>
                </div>
              </div>

              <div className="aqua-progress-box">
                <div className="aqua-progress-box-head">
                  <strong>Earned Badges</strong>
                  <span className="aqua-progress-muted">{earnedRecords.length} earned</span>
                </div>
                {earnedRecords.length > 0 ? (
                  <div className="aqua-badge-grid">
                    {earnedRecords.map((rec) => (
                      <div key={rec.id} className="aqua-badge-item is-earned">
                        <span aria-hidden="true">{rec.category === 'streak-milestone' ? '🔥' : '🏆'}</span>
                        <div>
                          <strong>{rec.threshold} {rec.category === 'streak-milestone' ? 'Day Streak' : 'Solved'}</strong>
                          <span>Earned</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="aqua-progress-note">Your first earned badges will appear here automatically. Previously earned badges stay preserved even if a streak breaks.</p>
                )}
              </div>

              {lockedMilestones.length > 0 && (
                <div className="aqua-progress-box">
                  <div className="aqua-progress-box-head">
                    <strong>Upcoming Badges</strong>
                    {lockedMilestones.length > 3 && (
                      <button type="button" className="aqua-progress-link-btn" onClick={() => setShowAllLocked((v) => !v)}>
                        {showAllLocked ? 'Show Less' : 'Show More'}
                      </button>
                    )}
                  </div>
                  <div className="aqua-badge-grid">
                    {visibleLocked.map((item) => (
                      <div key={item.id} className="aqua-badge-item is-locked">
                        <span aria-hidden="true">🔒</span>
                        <div>
                          <strong>{item.label}</strong>
                          <span>Locked</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'roadmap' && (
            <div className="aqua-progress-panel">
              <div className="aqua-progress-box">
                <div className="aqua-progress-box-head">
                  <strong>DSA Roadmap</strong>
                  <span className="aqua-progress-muted">Verified registry</span>
                </div>
                <p className="aqua-progress-note" style={{ marginBottom: '12px' }}>
                  Structured topic guide powered by Aqua&apos;s verified problem registry. Progress fills in only from confirmed synced solutions.
                </p>
                <div className="aqua-roadmap-list">
                  {DEFAULT_ROADMAP_TOPICS.map((topic) => (
                    <div key={topic.id} className="aqua-roadmap-item">
                      <div className="aqua-milestone-meta">
                        <span>{topic.label}</span>
                        <span className="aqua-progress-muted">0 / {topic.target}</span>
                      </div>
                      <div className="aqua-meter"><span style={{ width: '0%' }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
