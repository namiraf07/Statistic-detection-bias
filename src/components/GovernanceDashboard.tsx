import React, { useMemo, useState } from 'react';
import { FindingItem, FindingStatus, ProjectSummary, ScreenRoute, UserPersona } from '../types';
import { SeverityBadge } from './SeverityBadge';

interface GovernanceDashboardProps {
  user: UserPersona;
  findings: FindingItem[];
  onUpdateFinding: (id: string, patch: Partial<FindingItem>) => void;
  projects: ProjectSummary[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onNavigate: (route: ScreenRoute) => void;
  totalSampleRows: number;
  suppressedCellsCount: number;
  aiBudgetSpentRM: number;
}

const SEVERITY_ORDER: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Pass: 4,
};

export const GovernanceDashboard: React.FC<GovernanceDashboardProps> = ({
  user,
  findings,
  onUpdateFinding,
  projects,
  activeProjectId,
  onSelectProject,
  onNavigate,
  totalSampleRows,
  suppressedCellsCount,
  aiBudgetSpentRM,
}) => {
  const [lang, setLang] = useState<'en' | 'bm'>('en');
  const [showAllFindings, setShowAllFindings] = useState(false);
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [sodWarning, setSodWarning] = useState<string | null>(null);

  const criticalCount = findings.filter((f) => f.severity === 'Critical' && f.status !== 'Verified').length;
  const budgetLeftRM = Math.max(0, 1500 - aiBudgetSpentRM);

  const displayedFindings = useMemo(() => {
    const filtered = findings.filter((f) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        f.id.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.projectShort.toLowerCase().includes(q) ||
        f.status.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      const diff = (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9);
      return sortAsc ? diff : -diff;
    });

    return showAllFindings ? sorted : sorted.slice(0, 4);
  }, [findings, searchQuery, sortAsc, showAllFindings]);

  const narrativeCopy = {
    en: {
      headline: 'Lower approval rate measured for Indian credit applicants',
      body: 'In run_2026Q3_014 (n = 8,420 Indian vs n = 61,160 Chinese), the AltScore v2.3.1 model produced a Disparate Impact ratio of 0.71 (95% CI [0.67, 0.76]), below the 0.80 policy threshold. Postcode shows a proxy correlation (AUC 0.74). This describes measured system outputs under MOSTI AIGE Fairness & Inclusiveness principles.',
    },
    bm: {
      headline: 'Kadar kelulusan lebih rendah diukur bagi pemohon kredit India',
      body: 'Dalam run_2026Q3_014 (n = 8,420 India berbanding n = 61,160 Cina), model AltScore v2.3.1 mencatatkan nisbah Kesan Berbeza (DI) 0.71 (95% CI [0.67, 0.76]), di bawah ambang dasar 0.80. Poskod menunjukkan korelasi proksi (AUC 0.74). Ini menerangkan output sistem di bawah prinsip Keadilan & Keterangkuman AIGE MOSTI.',
    },
  };

  const handleStatusChange = (finding: FindingItem, nextStatus: FindingStatus) => {
    setSodWarning(null);
    if (nextStatus === 'Verified' && user.role !== 'Reviewer') {
      setSodWarning(
        `SoD-1 Guard: Only a Stats Reviewer (e.g., Hafiz Rahman) can grant final sign-off. Current role (${user.role}) can move status to "Pending sign-off".`
      );
      return;
    }

    const detailMap: Record<FindingStatus, string> = {
      New: 'SLA: 2d 14h left',
      Triaged: 'Queued for review',
      Remediating: `${user.name.split(' ')[0]} · SoD-1`,
      'Pending sign-off': 'Ready for Hafiz',
      Verified: `Signed off by ${user.name.split(' ')[0]}`,
      Waived: 'Waived +90d · ExCo',
    };

    onUpdateFinding(finding.id, {
      status: nextStatus,
      statusDetail: detailMap[nextStatus],
    });
    setSelectedFinding({
      ...finding,
      status: nextStatus,
      statusDetail: detailMap[nextStatus],
    });
  };

  return (
    <>
      {/* Page Heading & Simple Learning Notice */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Fairness &amp; Stats Overview
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
              See if data and AI models treat every group fairly, in 4 simple steps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('add-data')}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                edit_note
              </span>
              <span className="font-label text-label-lg">Add Data</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('make-graph')}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                bar_chart
              </span>
              <span className="font-label text-label-lg">Make Graph</span>
            </button>
          </div>
        </div>

        {/* Compliance Candour & Synthetic Data Notice */}
        <div className="rounded-md bg-light-surface-container-lowest/70 backdrop-blur-md border border-light-outline-variant/60 px-4 py-3 flex items-start sm:items-center gap-3">
          <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
            policy
          </span>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            These fairness rules (<span className="font-mono text-mono-sm text-light-on-surface">tp_bnm_default_v1</span>) follow{' '}
            <strong>MOSTI AIGE</strong> &amp; <strong>BNM FEAT</strong> guidelines (not legal advice). All numbers here are sample
            practice data—not real people.
          </p>
        </div>
      </section>

      {/* 4 KPI Posture Cards */}
      <section aria-label="Key posture metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-title text-title-md text-light-on-surface">Big Gaps Found</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">Fix within 3 days</p>
            </div>
            <SeverityBadge severity="Critical" />
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums shrink-0">{criticalCount}</p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">Ratio &lt; 0.80</span>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">Stats Checks</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">Saved so you can replay</p>
            </div>
            <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
              verified
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums shrink-0">6</p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              n = {totalSampleRows.toLocaleString('en-US')} rows
            </span>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">AI Helper Left</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">Explains stats simply</p>
            </div>
            <span className="material-symbols-outlined text-light-tertiary text-title-lg shrink-0" aria-hidden="true">
              auto_awesome
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums shrink-0">
              RM {budgetLeftRM.toLocaleString('en-US')}
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">of RM 1,500</span>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">Hidden Groups</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">Too few people (n &lt; 30)</p>
            </div>
            <span className="material-symbols-outlined text-light-secondary text-title-lg shrink-0" aria-hidden="true">
              visibility_off
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums shrink-0">
              {5 + suppressedCellsCount}
            </p>
            <span className="px-2 py-0.5 rounded-sm hatched-suppressed border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant">
              Privacy safe
            </span>
          </div>
        </article>
      </section>

      {/* Main 12-Column Split: Attention Needed Queue (8 cols) + Gemini Explainability (4 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">Attention Needed</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Findings requiring reviewer triage, SoD-guarded approval, or verification re-run.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllFindings((prev) => !prev)}
              className="font-label text-label-lg text-light-primary hover:underline shrink-0"
            >
              {showAllFindings ? 'Show top 4' : `View all ${findings.length}`}
            </button>
          </div>

          {showAllFindings && (
            <div className="flex items-center gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by finding ID, project, or status..."
                aria-label="Filter findings"
                className="w-full sm:w-80 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
          )}

          <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/60">
                  <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                    <span className="text-label-lg">Finding</span>
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                    <span className="text-label-lg">Metric &amp; CI</span>
                  </th>
                  <th scope="col" aria-sort={sortAsc ? 'ascending' : 'descending'} className="px-4 py-3 font-label text-light-on-surface">
                    <button
                      type="button"
                      onClick={() => setSortAsc((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-label-lg hover:text-light-primary"
                    >
                      <span>Severity</span>
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        {sortAsc ? 'arrow_upward' : 'arrow_downward'}
                      </span>
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                    <span className="text-label-lg">Status</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {displayedFindings.map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => {
                      setSelectedFinding(f);
                      setSodWarning(null);
                    }}
                    className="hover:bg-light-surface-container-low/60 transition-colors duration-state-change cursor-pointer"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {f.id} · {f.projectShort}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface">{f.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">
                      <div className="flex flex-col">
                        <span className="text-mono-md text-light-on-surface">{f.metricLabel}</span>
                        <span className="text-mono-sm text-light-on-surface-variant">{f.boundLabel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={f.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col">
                        <span
                          className={`font-label text-label-lg ${
                            f.status === 'Pending sign-off' ? 'text-light-primary' : 'text-light-on-surface'
                          }`}
                        >
                          {f.status}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{f.statusDetail}</span>
                      </div>
                    </td>
                  </tr>
                ))}
                {displayedFindings.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center font-body text-body-md text-light-on-surface-variant">
                      No findings match "{searchQuery}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gemini Explainability Narrative Preview (EN / BM Toggle) */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">Gemini Explainer</h2>
            <div
              className="inline-flex rounded-DEFAULT bg-light-surface-container-low/90 border border-light-outline-variant/60 p-0.5"
              role="group"
              aria-label="Narrative language"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={
                  lang === 'en'
                    ? 'px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm transition-colors duration-state-change'
                    : 'px-2.5 py-1 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm transition-colors duration-state-change'
                }
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bm')}
                className={
                  lang === 'bm'
                    ? 'px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm transition-colors duration-state-change'
                    : 'px-2.5 py-1 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm transition-colors duration-state-change'
                }
              >
                BM
              </button>
            </div>
          </div>

          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">fnd_0001 · gemini-2.5-flash</span>
                <h3 className="font-title text-title-md text-light-on-surface mt-0.5 text-balance">
                  {narrativeCopy[lang].headline}
                </h3>
              </div>
              <span className="material-symbols-outlined text-light-tertiary text-title-lg shrink-0" aria-hidden="true">
                auto_awesome
              </span>
            </header>

            <p className="font-body text-body-md text-light-on-surface text-pretty">{narrativeCopy[lang].body}</p>

            <div className="rounded-sm bg-light-surface-container-low/80 border border-light-outline-variant/50 px-3 py-2 flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">Numeral fidelity: 100%</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">Not legal advice</span>
            </div>

            <footer className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/40">
              <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">run_2026Q4_008: DI 0.83</span>
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="px-3 py-1.5 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
              >
                Compare
              </button>
            </footer>
          </article>
        </div>
      </section>

      {/* 4 Seeded Demo Projects Posture Grid */}
      <section aria-label="Project posture" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">Project Posture (Simedar Bank Berhad)</h2>
          <span className="font-body text-body-sm text-light-on-surface-variant">4 active projects · DPIA gates enforced</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {projects.map((p) => {
            const isSelected = p.id === activeProjectId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectProject(p.id);
                  onNavigate('check-bias');
                }}
                className={`h-full text-left rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border p-5 shadow-sm hover:bg-light-surface-container-lowest hover:border-light-primary/40 transition-colors duration-state-change flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-light-primary/50 ring-1 ring-light-primary/20' : 'border-light-outline-variant/60'
                }`}
              >
                <header className="flex flex-col gap-1.5 w-full">
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {p.sector} · {p.riskTier}
                    </span>
                    <SeverityBadge severity={p.badgeSeverity} label={p.badgeText} />
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">{p.title}</h3>
                </header>
                <div className="flex items-center justify-between w-full pt-3 border-t border-light-outline-variant/40 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  <span>{p.modelVersion}</span>
                  <span>{p.statsSummary}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Finding Triage & SoD Sign-Off Modal */}
      {selectedFinding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Triage finding ${selectedFinding.id}`}
          className="fixed inset-0 z-50 bg-light-on-background/35 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-xl flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {selectedFinding.id} · {selectedFinding.projectShort} · {selectedFinding.metricCode}
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface mt-0.5">{selectedFinding.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFinding(null)}
                aria-label="Close finding dialog"
                className="p-1.5 rounded-DEFAULT hover:bg-light-surface-container text-light-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </header>

            <div className="rounded-md bg-light-surface-container-low/90 border border-light-outline-variant/50 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-mono-md text-light-on-surface tabular-nums">{selectedFinding.metricLabel}</p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{selectedFinding.boundLabel}</p>
              </div>
              <SeverityBadge severity={selectedFinding.severity} />
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Update Workflow State (Current: {selectedFinding.status})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(['Triaged', 'Remediating', 'Pending sign-off', 'Verified'] as FindingStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(selectedFinding, st)}
                    className={
                      selectedFinding.status === st
                        ? 'px-3 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm'
                        : 'px-3 py-2 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant/60 text-light-on-surface font-label text-label-sm hover:bg-light-surface-container'
                    }
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {sodWarning && (
              <div className="rounded-sm bg-high-container border border-high/30 p-3 font-body text-body-sm text-on-high-container">
                {sodWarning}
              </div>
            )}

            <footer className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={() => {
                  onSelectProject(selectedFinding.projectId);
                  setSelectedFinding(null);
                  onNavigate('check-bias');
                }}
                className="font-label text-label-lg text-light-primary hover:underline"
              >
                Open Full Bias Run
              </button>
              <button
                type="button"
                onClick={() => setSelectedFinding(null)}
                className="px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                Done
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Run Comparison Modal */}
      {showCompareModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare runs"
          className="fixed inset-0 z-50 bg-light-on-background/35 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-xl flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">AltScore v2.3.1 vs v2.4.0-rc1</span>
                <h3 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                  Verification Run Comparison
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                aria-label="Close comparison dialog"
                className="p-1.5 rounded-DEFAULT hover:bg-light-surface-container text-light-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-md bg-critical-container/35 border border-critical/25 p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-on-surface">run_2026Q3_014</span>
                  <SeverityBadge severity="Critical" label="Baseline" />
                </div>
                <p className="font-headline text-headline-md text-light-on-surface tabular-nums">DI 0.71 [0.67, 0.76]</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Includes raw <span className="font-mono">postcode</span> feature (Proxy AUC 0.74). Indian applicants below 4/5 rule.
                </p>
              </div>
              <div className="rounded-md bg-pass-container/50 border border-pass/30 p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-on-surface">run_2026Q4_008</span>
                  <SeverityBadge severity="Pass" label="Mitigated" />
                </div>
                <p className="font-headline text-headline-md text-light-on-surface tabular-nums">DI 0.83 [0.79, 0.87]</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Coarsened postcode + stratified reweighing. Clears 0.80 threshold (+0.12 recovery).
                </p>
              </div>
            </div>

            <footer className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={() => {
                  setShowCompareModal(false);
                  onNavigate('check-bias');
                }}
                className="px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                Inspect Detailed Results
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
};
