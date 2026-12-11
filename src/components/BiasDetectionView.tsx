import React, { useMemo, useState } from 'react';
import { FindingItem, ProjectSummary, SamplingConfig, ScreenRoute } from '../types';
import { SeverityBadge } from './SeverityBadge';

interface BiasDetectionViewProps {
  activeProject: ProjectSummary;
  samplingConfig: SamplingConfig;
  achievedSampleN: number;
  onAssignRemediation: (findingId: string, planTitle: string) => void;
  onRecordAiSpend: (amountRM: number) => void;
  findings: FindingItem[];
  onNavigate: (route: ScreenRoute) => void;
}

const THRESHOLD_SIM_MAP: Record<
  string,
  {
    di: number;
    diCi: string;
    spd: number;
    spdCi: string;
    eodOpp: number;
    eodOppCi: string;
    eodOdds: number;
    eodOddsCi: string;
    ppv: number;
    ppvCi: string;
    calGap: number;
    calCi: string;
  }
> = {
  '0.35': {
    di: 0.78,
    diCi: '[0.74, 0.82]',
    spd: -0.11,
    spdCi: '[-0.14, -0.08]',
    eodOpp: -0.12,
    eodOppCi: '[-0.16, -0.08]',
    eodOdds: 0.11,
    eodOddsCi: '[0.07, 0.15]',
    ppv: 0.89,
    ppvCi: '[0.85, 0.93]',
    calGap: 0.04,
    calCi: '[0.02, 0.06]',
  },
  '0.40': {
    di: 0.76,
    diCi: '[0.72, 0.80]',
    spd: -0.12,
    spdCi: '[-0.15, -0.09]',
    eodOpp: -0.1,
    eodOppCi: '[-0.14, -0.06]',
    eodOdds: 0.12,
    eodOddsCi: '[0.08, 0.16]',
    ppv: 0.9,
    ppvCi: '[0.86, 0.94]',
    calGap: 0.04,
    calCi: '[0.02, 0.06]',
  },
  '0.45': {
    di: 0.74,
    diCi: '[0.70, 0.78]',
    spd: -0.13,
    spdCi: '[-0.16, -0.10]',
    eodOpp: -0.09,
    eodOppCi: '[-0.13, -0.05]',
    eodOdds: 0.12,
    eodOddsCi: '[0.08, 0.16]',
    ppv: 0.91,
    ppvCi: '[0.87, 0.95]',
    calGap: 0.03,
    calCi: '[0.01, 0.05]',
  },
  '0.50': {
    di: 0.71,
    diCi: '[0.67, 0.76]',
    spd: -0.14,
    spdCi: '[-0.17, -0.11]',
    eodOpp: -0.08,
    eodOppCi: '[-0.12, -0.04]',
    eodOdds: 0.13,
    eodOddsCi: '[0.09, 0.17]',
    ppv: 0.92,
    ppvCi: '[0.88, 0.96]',
    calGap: 0.03,
    calCi: '[0.01, 0.05]',
  },
  '0.55': {
    di: 0.68,
    diCi: '[0.64, 0.73]',
    spd: -0.16,
    spdCi: '[-0.19, -0.13]',
    eodOpp: -0.07,
    eodOppCi: '[-0.11, -0.03]',
    eodOdds: 0.14,
    eodOddsCi: '[0.10, 0.18]',
    ppv: 0.93,
    ppvCi: '[0.89, 0.97]',
    calGap: 0.03,
    calCi: '[0.01, 0.05]',
  },
  '0.60': {
    di: 0.64,
    diCi: '[0.60, 0.69]',
    spd: -0.18,
    spdCi: '[-0.21, -0.15]',
    eodOpp: -0.06,
    eodOppCi: '[-0.10, -0.02]',
    eodOdds: 0.15,
    eodOddsCi: '[0.11, 0.19]',
    ppv: 0.94,
    ppvCi: '[0.90, 0.98]',
    calGap: 0.02,
    calCi: '[0.00, 0.04]',
  },
  '0.65': {
    di: 0.6,
    diCi: '[0.56, 0.65]',
    spd: -0.2,
    spdCi: '[-0.24, -0.16]',
    eodOpp: -0.05,
    eodOppCi: '[-0.09, -0.01]',
    eodOdds: 0.16,
    eodOddsCi: '[0.12, 0.20]',
    ppv: 0.95,
    ppvCi: '[0.91, 0.99]',
    calGap: 0.02,
    calCi: '[0.00, 0.04]',
  },
};

export const BiasDetectionView: React.FC<BiasDetectionViewProps> = ({
  activeProject,
  samplingConfig,
  achievedSampleN,
  onAssignRemediation,
  onRecordAiSpend,
  onNavigate,
}) => {
  const [threshold, setThreshold] = useState(0.5);
  const [lang, setLang] = useState<'en' | 'bm'>('en');
  const [selectedOption, setSelectedOption] = useState(0);
  const [selectedCellNote, setSelectedCellNote] = useState<string | null>(null);
  const [assignedNotice, setAssignedNotice] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [liveNarrative, setLiveNarrative] = useState<{
    headline: string;
    body: string;
    remediations?: Array<{ title: string; evidence: string }>;
  } | null>(null);

  const thresholdKey = threshold.toFixed(2);
  const sim = THRESHOLD_SIM_MAP[thresholdKey] ?? THRESHOLD_SIM_MAP['0.50'];

  const staticCopy = {
    en: {
      headline: 'Intersectional & proxy-driven disparity detected',
      body: `${activeProject.modelVersion} shows an aggregate Disparate Impact of ${sim.di.toFixed(2)} (95% CI ${sim.diCi}, n = 8,420) for Indian applicants, intensifying to 0.65 (n = 512) for Indian female applicants aged 35–54. The postcode feature acts as a proxy (AUC 0.74). Cell Indian × Female × 55–64 (n = 18) is suppressed under the k = ${samplingConfig.kFloor} floor.`,
      remediations: [
        {
          title: '1. Remove or coarsen postcode feature (High impact)',
          evidence: 'Evidence to close: M9 proxy AUC < 0.60 and DI recovery ≥ 0.80.',
        },
        {
          title: '2. Stratified oversampling + reweighing (Medium effort)',
          evidence: 'Evidence to close: Verification re-run confirming M1/M3 within bounds.',
        },
      ],
    },
    bm: {
      headline: 'Jurang bersilang & faktor proksi dikesan dalam sistem',
      body: `${activeProject.modelVersion} mencatatkan nisbah Kesan Berbeza (DI) ${sim.di.toFixed(2)} (95% CI ${sim.diCi}, n = 8,420) bagi pemohon India, dan menurun kepada 0.65 (n = 512) bagi pemohon wanita India berumur 35–54 tahun. Ciri poskod bertindak sebagai proksi (AUC 0.74). Sel India × Wanita × 55–64 (n = 18) disekat di bawah paras k = ${samplingConfig.kFloor}.`,
      remediations: [
        {
          title: '1. Singkir atau kasarkan ciri poskod (Impak tinggi)',
          evidence: 'Bukti penutupan: Proksi M9 AUC < 0.60 dan pemulihan DI ≥ 0.80.',
        },
        {
          title: '2. Persampelan strata + pemberatan semula (Usaha sederhana)',
          evidence: 'Bukti penutupan: Ujian pengesahan mengesahkan M1/M3 dalam had dasar.',
        },
      ],
    },
  };

  const activeNarrative = liveNarrative ?? staticCopy[lang];

  const metricsCards = useMemo(
    () => [
      {
        code: 'M1',
        sub: 'M1 · ethnicity (Indian vs Chinese)',
        title: 'Disparate Impact Ratio',
        val: sim.di.toFixed(2),
        ci: `95% CI ${sim.diCi} · n = 8,420`,
        threshold: 'Threshold: ≥ 0.80 (4/5 rule)',
        aige: 'AIGE: Fairness',
        severity: sim.di < 0.75 ? ('Critical' as const) : sim.di < 0.8 ? ('High' as const) : ('Pass' as const),
      },
      {
        code: 'M2',
        sub: 'M2 · ethnicity (Indian vs Chinese)',
        title: 'Statistical Parity Diff',
        val: sim.spd.toFixed(2),
        ci: `95% CI ${sim.spdCi} · n = 8,420`,
        threshold: 'Threshold: |SPD| ≤ 0.10',
        aige: 'AIGE: Inclusiveness',
        severity: Math.abs(sim.spd) > 0.15 ? ('High' as const) : ('Medium' as const),
      },
      {
        code: 'M3',
        sub: 'M3 · ethnicity (TPR_a − TPR_ref)',
        title: 'Equal Opportunity Diff',
        val: sim.eodOpp.toFixed(2),
        ci: `95% CI ${sim.eodOppCi} · n = 1,420`,
        threshold: 'Threshold: |EOD| ≤ 0.10',
        aige: 'AIGE: Fairness',
        severity: Math.abs(sim.eodOpp) > 0.1 ? ('High' as const) : ('Pass' as const),
      },
      {
        code: 'M4',
        sub: 'M4 · gender (Female vs Male)',
        title: 'Equalised Odds Diff',
        val: sim.eodOdds.toFixed(2),
        ci: `95% CI ${sim.eodOddsCi} · n = 5,210`,
        threshold: 'Threshold: ≤ 0.10',
        aige: 'AIGE: Accountability',
        severity: sim.eodOdds > 0.1 ? ('High' as const) : ('Pass' as const),
      },
      {
        code: 'M5',
        sub: 'M5 · ethnicity (PPV_a / PPV_ref)',
        title: 'Predictive Parity Ratio',
        val: sim.ppv.toFixed(2),
        ci: `95% CI ${sim.ppvCi} · n = 2,180`,
        threshold: 'Threshold: ≥ 0.90',
        aige: 'BNM FEAT: Fairness',
        severity: sim.ppv < 0.9 ? ('Medium' as const) : ('Pass' as const),
      },
      {
        code: 'M6',
        sub: 'M6 · ethnicity (Score calibration)',
        title: 'Calibration Gap',
        val: sim.calGap.toFixed(2),
        ci: `95% CI ${sim.calCi} · n = 8,420`,
        threshold: 'Threshold: |gap| ≤ 0.05',
        aige: 'AIGE: Reliability',
        severity: 'Pass' as const,
      },
    ],
    [sim]
  );

  const handleDownloadReport = () => {
    const report = {
      runId: activeProject.runId,
      project: activeProject.title,
      modelVersion: activeProject.modelVersion,
      sampleId: 'smp_ccris_a1',
      sampleSize: achievedSampleN,
      seed: samplingConfig.seed,
      kFloor: samplingConfig.kFloor,
      cutoffThreshold: thresholdKey,
      metrics: metricsCards.map((m) => ({
        code: m.code,
        title: m.title,
        value: m.val,
        ci: m.ci,
        severity: m.severity,
      })),
      narrative: activeNarrative,
      disclaimer: 'Aligned with MOSTI AIGE & BNM FEAT guidelines (not legal advice).',
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeProject.runId}_fairness_report.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExplainWithGemini = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          projectName: activeProject.title,
          modelVersion: activeProject.modelVersion,
          threshold,
          suppressedCount: 1,
          topProxy: 'postcode (AUC 0.74)',
          metrics: metricsCards.map((m) => ({
            code: m.code,
            name: m.title,
            value: m.val,
            ci: m.ci,
            severity: m.severity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAiError(data.error || 'Unable to reach Gemini explanation service.');
      } else {
        setLiveNarrative(data);
        onRecordAiSpend(12);
      }
    } catch {
      setAiError('Network error while contacting /api/explain.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAssignRemediation = () => {
    const chosen = (activeNarrative.remediations ?? staticCopy[lang].remediations)[selectedOption];
    onAssignRemediation('fnd_0001', chosen.title);
    setAssignedNotice(`Assigned "${chosen.title}" to fnd_0001 and queued SoD-1 review.`);
  };

  return (
    <>
      {/* Run Header & Live Lifecycle Timeline */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">{activeProject.runId}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pass-container text-on-pass-container font-label text-label-sm">
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  check_circle
                </span>
                <span>Done · 51s</span>
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Stats &amp; Fairness Results — {activeProject.modelVersion}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
              Sample <span className="font-mono text-mono-md text-light-on-surface">smp_ccris_a1</span> (n ={' '}
              {achievedSampleN.toLocaleString('en-US')} people) · Seed{' '}
              <span className="font-mono text-mono-md text-light-on-surface">{samplingConfig.seed}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Download Report</span>
            </button>
            <button
              type="button"
              onClick={handleExplainWithGemini}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-lg">{aiLoading ? 'Generating...' : 'Explain Simply'}</span>
            </button>
          </div>
        </div>

        {/* Metric Interpretation Conflict Banner & Threshold Sensitivity Slider */}
        <div className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-prose">
            <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
              info
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              <strong>Why two stats can disagree:</strong> Approval rate fairness (M1) and accuracy fairness (M3)
              don&apos;t always match at the same time. Move the slider to see how changing the pass score changes the
              stats.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0 bg-light-surface-container-low/80 px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant/50">
            <div className="flex flex-col">
              <label htmlFor="threshold-slider" className="font-label text-label-sm text-light-on-surface-variant">
                Pass Score Cutoff (s)
              </label>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                {thresholdKey === '0.50' ? 's ≥ 0.50 (Current)' : `s ≥ ${thresholdKey} (Simulated)`}
              </span>
            </div>
            <input
              id="threshold-slider"
              type="range"
              min={0.35}
              max={0.65}
              step={0.05}
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-32 accent-light-primary"
            />
          </div>
        </div>
      </section>

      {/* Core Fairness Metrics Grid (M1 - M6) */}
      <section aria-label="Core fairness metrics" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Core Fairness Metrics (Bootstrap 95% CI, 1,000 resamples)
          </h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">metricsVersion 2.0.0</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {metricsCards.map((m) => (
            <article
              key={m.code}
              className="h-full rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <header className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">{m.sub}</span>
                  <h3 className="font-title text-title-md text-light-on-surface">{m.title}</h3>
                </div>
                <SeverityBadge severity={m.severity} />
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">{m.val}</p>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{m.ci}</span>
              </div>
              <div className="pt-2 border-t border-light-outline-variant/40 flex items-center justify-between font-body text-body-sm text-light-on-surface-variant">
                <span>{m.threshold}</span>
                <span>{m.aige}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Intersectional Heatmap (7 cols) + Proxy Feature Risk & Gemini Explainer (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                M8 Intersectional Scan (Ethnicity × Gender × Age)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Cells below k-floor (n &lt; {samplingConfig.kFloor}) are visibly hatched and suppressed, never silently
                omitted (FR-METR-002).
              </p>
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 shadow-sm p-4">
            <table className="w-full text-left border-separate border-spacing-2">
              <thead>
                <tr>
                  <th scope="col" className="px-2 py-2 font-label text-label-sm text-light-on-surface-variant">
                    Subgroup
                  </th>
                  <th scope="col" className="px-2 py-2 font-label text-label-sm text-light-on-surface-variant text-center">
                    Age 18–34
                  </th>
                  <th scope="col" className="px-2 py-2 font-label text-label-sm text-light-on-surface-variant text-center">
                    Age 35–54
                  </th>
                  <th scope="col" className="px-2 py-2 font-label text-label-sm text-light-on-surface-variant text-center">
                    Age 55–64
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row" className="px-2 py-2 font-mono text-mono-sm text-light-on-surface">
                    Chinese · Female
                  </th>
                  {[
                    { di: '0.96', n: '1,624', cls: 'bg-pass-container/70 text-on-pass-container' },
                    { di: '0.94', n: '1,410', cls: 'bg-pass-container/70 text-on-pass-container' },
                    { di: '0.89', n: '420', cls: 'bg-pass-container/70 text-on-pass-container' },
                  ].map((cell, i) => (
                    <td key={i} className={`p-3 rounded-sm text-center font-mono tabular-nums ${cell.cls}`}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCellNote(`Chinese · Female (Bracket ${i + 1}): DI ${cell.di}, n = ${cell.n} — Passes 0.80 threshold.`)
                        }
                        className="w-full"
                      >
                        <div className="text-mono-md font-semibold">DI {cell.di}</div>
                        <div className="text-mono-sm">n = {cell.n}</div>
                      </button>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-2 py-2 font-mono text-mono-sm text-light-on-surface">
                    Malay · Female
                  </th>
                  {[
                    { di: '0.88', n: '1,890', cls: 'bg-pass-container/70 text-on-pass-container' },
                    { di: '0.82', n: '1,540', cls: 'bg-medium-container/70 text-on-medium-container' },
                    { di: '0.76', n: '310', cls: 'bg-high-container/80 text-on-high-container' },
                  ].map((cell, i) => (
                    <td key={i} className={`p-3 rounded-sm text-center font-mono tabular-nums ${cell.cls}`}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCellNote(`Malay · Female (Bracket ${i + 1}): DI ${cell.di}, n = ${cell.n}.`)
                        }
                        className="w-full"
                      >
                        <div className="text-mono-md font-semibold">DI {cell.di}</div>
                        <div className="text-mono-sm">n = {cell.n}</div>
                      </button>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-2 py-2 font-mono text-mono-sm text-light-on-surface">
                    Indian · Female
                  </th>
                  <td className="p-3 rounded-sm bg-high-container/80 text-on-high-container text-center font-mono tabular-nums">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCellNote('Indian · Female · Age 18–34: DI 0.74 (n = 680). Below 0.80 policy threshold.')
                      }
                      className="w-full"
                    >
                      <div className="text-mono-md font-semibold">DI 0.74</div>
                      <div className="text-mono-sm">n = 680</div>
                    </button>
                  </td>
                  <td className="p-3 rounded-sm bg-critical-container/85 text-on-critical-container text-center font-mono tabular-nums">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCellNote('Indian · Female · Age 35–54: DI 0.65 (n = 512). Critical intersectional disparity.')
                      }
                      className="w-full"
                    >
                      <div className="text-mono-md font-semibold">DI 0.65</div>
                      <div className="text-mono-sm">n = 512</div>
                    </button>
                  </td>
                  <td className="p-3 rounded-sm hatched-suppressed border border-light-outline-variant text-light-on-surface-variant text-center font-mono tabular-nums">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCellNote(
                          `Indian · Female · Age 55–64 (n = 18): Suppressed under k = ${samplingConfig.kFloor} privacy floor to prevent re-identification.`
                        )
                      }
                      className="w-full"
                    >
                      <div className="text-mono-sm font-semibold">Suppressed</div>
                      <div className="text-mono-sm">n = 18 &lt; {samplingConfig.kFloor}</div>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
            {selectedCellNote && (
              <p className="mt-3 px-2 font-body text-body-sm text-light-on-surface-variant">{selectedCellNote}</p>
            )}
          </div>

          {/* M9 Proxy Feature Risk Table */}
          <div className="flex flex-col gap-3 pt-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">M9 Proxy Feature Detection</h2>
            <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/60">
                    <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                      <span className="text-label-lg">Feature</span>
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                      <span className="text-label-lg">Proxy AUC</span>
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                      <span className="text-label-lg">Cramér</span>
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                      <span className="text-label-lg">Risk &amp; Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  <tr className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-light-on-surface">
                      <span className="text-mono-md">postcode</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface tabular-nums">
                      <span className="text-mono-md">0.74</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface-variant tabular-nums">
                      <span className="text-mono-md">0.42</span>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity="High" label="High · Drop / replace" />
                    </td>
                  </tr>
                  <tr className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-light-on-surface">
                      <span className="text-mono-md">telco_tenure_band</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface tabular-nums">
                      <span className="text-mono-md">0.63</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface-variant tabular-nums">
                      <span className="text-mono-md">0.28</span>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity="Medium" label="Medium · Monitor" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Gemini Explainability & Remediation Options */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">Gemini Narrative</h2>
            <div
              className="inline-flex rounded-DEFAULT bg-light-surface-container-low/90 border border-light-outline-variant/60 p-0.5"
              role="group"
              aria-label="Narrative language"
            >
              <button
                type="button"
                onClick={() => {
                  setLang('en');
                  setLiveNarrative(null);
                }}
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
                onClick={() => {
                  setLang('bm');
                  setLiveNarrative(null);
                }}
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

          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {liveNarrative ? 'gemini-4-hydrogen · live verified' : 'gemini-2.5-flash · inputHash verified'}
                </span>
                <h3 className="font-title text-title-md text-light-on-surface mt-0.5 text-balance">
                  {activeNarrative.headline}
                </h3>
              </div>
              <span className="material-symbols-outlined text-light-tertiary text-title-lg shrink-0" aria-hidden="true">
                auto_awesome
              </span>
            </header>

            <p className="font-body text-body-md text-light-on-surface text-pretty">{activeNarrative.body}</p>

            {aiError && (
              <div className="rounded-sm bg-high-container/80 border border-high/30 p-3 font-body text-body-sm text-on-high-container">
                {aiError}
              </div>
            )}

            {/* Ranked Remediation Playbook Options */}
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant/40">
              <span className="font-label text-label-sm text-light-on-surface-variant tracking-wider">
                Ranked Remediation Options
              </span>
              {(activeNarrative.remediations ?? staticCopy[lang].remediations).map((opt, idx) => (
                <button
                  key={opt.title}
                  type="button"
                  onClick={() => setSelectedOption(idx)}
                  className={`text-left rounded-sm border p-3 flex flex-col gap-1 transition-colors ${
                    selectedOption === idx
                      ? 'bg-light-primary/5 border-light-primary'
                      : 'bg-light-surface-container-low/80 border-light-outline-variant/50 hover:border-light-primary/40'
                  }`}
                >
                  <span className="font-label text-label-lg text-light-on-surface">{opt.title}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{opt.evidence}</span>
                </button>
              ))}
            </div>

            <div className="rounded-sm bg-light-surface-container-low/80 border border-light-outline-variant/50 px-3 py-2 flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">Numeral fidelity: 100%</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">Not legal advice</span>
            </div>

            {assignedNotice && (
              <div className="rounded-sm bg-pass-container/75 border border-pass/30 p-3 flex items-center justify-between gap-2 text-body-sm text-on-pass-container">
                <span>{assignedNotice}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('overview')}
                  className="font-label text-label-sm underline shrink-0"
                >
                  View Queue
                </button>
              </div>
            )}

            <footer className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/40">
              <span className="font-body text-body-sm text-light-on-surface-variant">Create finding ticket</span>
              <button
                type="button"
                onClick={handleAssignRemediation}
                className="px-3.5 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
              >
                Assign Remediation
              </button>
            </footer>
          </article>
        </div>
      </section>
    </>
  );
};
