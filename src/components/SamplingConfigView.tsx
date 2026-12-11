import React, { useMemo, useState } from 'react';
import { ProjectSummary, SamplingConfig, SamplingStrategyId, ScreenRoute } from '../types';
import {
  calculateTwoProportionPower,
  deterministicShortHash,
  generateStrataPreview,
} from '../utils/stats';

interface SamplingConfigViewProps {
  activeProject: ProjectSummary;
  config: SamplingConfig;
  onChangeConfig: (next: SamplingConfig) => void;
  onSaveSamplePlan: (achievedN: number, suppressedCount: number) => void;
  onNavigate: (route: ScreenRoute) => void;
}

const ATTRIBUTE_OPTIONS = [
  { id: 'gender', label: 'gender' },
  { id: 'ethnicity', label: 'ethnicity' },
  { id: 'age_band', label: 'age_band' },
  { id: 'state', label: 'state (Sabah/Sarawak check)' },
  { id: 'income_band', label: 'income_band (B40/M40/T20)' },
];

export const SamplingConfigView: React.FC<SamplingConfigViewProps> = ({
  activeProject,
  config,
  onChangeConfig,
  onSaveSamplePlan,
  onNavigate,
}) => {
  const [depthNotice, setDepthNotice] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const powerResult = useMemo(
    () => calculateTwoProportionPower(config.alpha, config.power, config.baseRate),
    [config.alpha, config.power, config.baseRate]
  );

  const preview = useMemo(() => generateStrataPreview(config), [config]);

  const configHash = useMemo(
    () =>
      deterministicShortHash(
        `${config.strategy}:${config.targetN}:${config.selectedAttributes.join(',')}:${config.kFloor}:${config.seed}`
      ),
    [config]
  );

  const toggleAttribute = (attrId: string) => {
    setDepthNotice(null);
    const exists = config.selectedAttributes.includes(attrId);
    if (exists) {
      if (config.selectedAttributes.length <= 1) {
        setDepthNotice('Keep at least 1 protected attribute selected.');
        return;
      }
      onChangeConfig({
        ...config,
        selectedAttributes: config.selectedAttributes.filter((a) => a !== attrId),
      });
    } else {
      if (config.selectedAttributes.length >= 3) {
        setDepthNotice('Maximum intersection depth is 3 protected attributes. Uncheck one first.');
        return;
      }
      onChangeConfig({
        ...config,
        selectedAttributes: [...config.selectedAttributes, attrId],
      });
    }
  };

  const handleDownloadCsv = () => {
    const header = 'stratum_key,sampled_n,share_pct,achieved_power,status';
    const body = preview.rows
      .map(
        (r) =>
          `"${r.key}",${r.suppressed ? 'SUPPRESSED' : r.sampledN},${r.sharePct},${r.achievedPower},${
            r.suppressed ? `Suppressed (n < ${config.kFloor})` : 'Adequate'
          }`
      )
      .join('\n');
    const blob = new Blob([`${header}\n${body}\n`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smp_${activeProject.id}_seed_${config.seed}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePlan = () => {
    onSaveSamplePlan(preview.achievedN, preview.suppressedCount);
    setSavedBanner(
      `Saved Sample Plan (smp_ccris_a1 · n = ${preview.achievedN.toLocaleString('en-US')} rows · ${configHash}).`
    );
  };

  return (
    <>
      {/* Page Header & Dataset Context */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Build a Fair Sample
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
              Pick how many rows to study from{' '}
              <span className="font-mono text-mono-md text-light-on-surface">{activeProject.datasetId}</span> (
              {activeProject.datasetRows.toLocaleString('en-US')} rows) so every group has enough data for a reliable stats
              test.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Download Sample CSV</span>
            </button>
            <button
              type="button"
              onClick={handleSavePlan}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Save Sample Plan</span>
            </button>
          </div>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="rounded-md bg-pass-container/75 border border-pass/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-on-pass-container"
          >
            <span className="font-body text-body-sm">{savedBanner}</span>
            <button
              type="button"
              onClick={() => onNavigate('check-bias')}
              className="font-label text-label-sm underline shrink-0"
            >
              Next: 3. Check Bias →
            </button>
          </div>
        )}

        {/* 4-Step Pipeline Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Sample builder steps">
          <div className="rounded-md bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-primary/40 px-4 py-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
              1
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface">Pick Method</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {config.strategy.replace(/_/g, ' ')} · {config.selectedAttributes.length} groups
              </p>
            </div>
          </div>
          <div className="rounded-md bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-primary/40 px-4 py-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
              2
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface">Sample Size Math</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {Math.round(parseFloat(config.alpha) * 100)}% error · {Math.round(parseFloat(config.power) * 100)}% power
              </p>
            </div>
          </div>
          <div className="rounded-md bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant/60 px-4 py-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm flex items-center justify-center shrink-0">
              3
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface">Check Group Sizes</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                Hide if fewer than {config.kFloor}
              </p>
            </div>
          </div>
          <div className="rounded-md bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant/60 px-4 py-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm flex items-center justify-center shrink-0">
              4
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface">Save &amp; Score</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                Quality {preview.qualityScore} / 100
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Configuration Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-5">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  1. Sampling Strategy &amp; Intersectional Strata
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Select from 8 deterministic strategies and up to 3 protected attributes (max intersection depth = 3).
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pass-container text-on-pass-container font-label text-label-sm shrink-0">
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  check_circle
                </span>
                <span>DPIA Clear</span>
              </span>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="strategy-select" className="font-label text-label-lg text-light-on-surface">
                  Sampling Strategy
                </label>
                <select
                  id="strategy-select"
                  value={config.strategy}
                  onChange={(e) =>
                    onChangeConfig({ ...config, strategy: e.target.value as SamplingStrategyId })
                  }
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 text-light-on-surface font-body text-body-md px-3 py-2.5 focus:border-light-primary focus:outline-none"
                >
                  <option value="stratified_min_per_group">Stratified — Minimum per group (Default)</option>
                  <option value="stratified_proportional">Stratified — Proportional to population</option>
                  <option value="stratified_equal">Stratified — Equal allocation (reweighted)</option>
                  <option value="outcome_balanced">Outcome-balanced (group × outcome)</option>
                  <option value="srs">Simple Random Sampling (SRS)</option>
                  <option value="temporal_window">Temporal window (deployment era)</option>
                  <option value="cluster">Cluster sampling (branch / region)</option>
                  <option value="active_learning">Active-learning (uncertainty |p − 0.5|)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="target-n" className="font-label text-label-lg text-light-on-surface">
                  Target Total Sample (Requested N)
                </label>
                <input
                  id="target-n"
                  type="number"
                  value={config.targetN}
                  min={500}
                  max={240000}
                  step={500}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      targetN: Math.min(240000, Math.max(500, Number(e.target.value) || 12000)),
                    })
                  }
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 text-light-on-surface font-mono text-mono-md tabular-nums px-3 py-2.5 focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Protected Attributes Selection */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-on-surface">
                  Protected Attributes ({config.selectedAttributes.length} of 5 selected)
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">Max depth: 3</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ATTRIBUTE_OPTIONS.map((attr) => {
                  const checked = config.selectedAttributes.includes(attr.id);
                  return (
                    <label
                      key={attr.id}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-DEFAULT border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-light-primary/10 border-light-primary/40 text-light-on-surface'
                          : 'bg-light-surface-container-low/80 border-light-outline-variant/60 text-light-on-surface-variant'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAttribute(attr.id)}
                        className="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
                      />
                      <span className="font-mono text-mono-sm">{attr.label}</span>
                    </label>
                  );
                })}
              </div>
              {depthNotice && (
                <p className="font-body text-body-sm text-on-high-container">{depthNotice}</p>
              )}
            </div>

            {/* k-anonymity floor & oversampling */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant/40">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="k-floor" className="font-label text-label-lg text-light-on-surface">
                    k-Anonymity Floor
                  </label>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">n ≥ {config.kFloor}</span>
                </div>
                <input
                  id="k-floor"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={config.kFloor}
                  onChange={(e) => onChangeConfig({ ...config, kFloor: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Cells below k are suppressed, never merged into &quot;Other&quot;.
                </p>
              </div>

              <div className="flex flex-col justify-center gap-2">
                <label className="inline-flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.emitWeights}
                    onChange={(e) => onChangeConfig({ ...config, emitWeights: e.target.checked })}
                    className="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
                  />
                  <span className="font-label text-label-lg text-light-on-surface">
                    Emit inverse-probability weight column
                  </span>
                </label>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Required when oversampling rare subgroups (FR-SAMP-006).
                </p>
              </div>
            </div>
          </article>

          {/* Step 2: Power Analysis Calculator */}
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-5">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  2. Statistical Power Analysis Calculator
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Two-proportion comparison matching statsmodels reference within 1e-3 (FR-SAMP-001).
                </p>
              </div>
              <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
                calculate
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-alpha" className="font-label text-label-lg text-light-on-surface">
                  Significance (α)
                </label>
                <select
                  id="input-alpha"
                  value={config.alpha}
                  onChange={(e) =>
                    onChangeConfig({ ...config, alpha: e.target.value as SamplingConfig['alpha'] })
                  }
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md text-light-on-surface px-3 py-2"
                >
                  <option value="0.01">0.01 (z = 2.576)</option>
                  <option value="0.05">0.05 (z = 1.960)</option>
                  <option value="0.10">0.10 (z = 1.645)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-power" className="font-label text-label-lg text-light-on-surface">
                  Power (1 − β)
                </label>
                <select
                  id="input-power"
                  value={config.power}
                  onChange={(e) =>
                    onChangeConfig({ ...config, power: e.target.value as SamplingConfig['power'] })
                  }
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md text-light-on-surface px-3 py-2"
                >
                  <option value="0.80">0.80 (z = 0.842)</option>
                  <option value="0.85">0.85 (z = 1.036)</option>
                  <option value="0.90">0.90 (z = 1.282)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-baserate" className="font-label text-label-lg text-light-on-surface">
                  Base Rate (p₁)
                </label>
                <input
                  id="input-baserate"
                  type="number"
                  value={config.baseRate}
                  min={0.02}
                  max={0.5}
                  step={0.01}
                  onChange={(e) =>
                    onChangeConfig({ ...config, baseRate: parseFloat(e.target.value) || 0.1 })
                  }
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md tabular-nums text-light-on-surface px-3 py-2"
                />
              </div>
            </div>

            <div className="rounded-md bg-light-surface-container-low/90 border border-light-outline-variant/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Exact Formula Working (Detect DI &lt; 0.80)
                </span>
                <p className="font-mono text-mono-sm text-light-on-surface tabular-nums break-all">
                  {powerResult.formula}
                </p>
              </div>
              <div className="flex flex-col items-start sm:items-end shrink-0">
                <span className="font-label text-label-sm text-light-on-surface-variant">Required per group</span>
                <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                  {powerResult.n.toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </article>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Sampling Quality Score</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Composite diagnostic for sample plan (FR-SAMP-008)
                </p>
              </div>
              <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                {preview.qualityScore}
                <span className="font-body text-body-md text-light-on-surface-variant">/100</span>
              </span>
            </header>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between font-body text-body-sm">
                  <span className="text-light-on-surface">Statistical Power (Target ≥ 0.80)</span>
                  <span className="font-mono text-mono-sm tabular-nums text-light-on-surface">{preview.powerPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                  <div className="h-2 rounded-full bg-light-primary" style={{ width: `${preview.powerPct}%` }} />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between font-body text-body-sm">
                  <span className="text-light-on-surface">Group Balance (Min-per-group)</span>
                  <span className="font-mono text-mono-sm tabular-nums text-light-on-surface">{preview.balancePct}%</span>
                </div>
                <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                  <div className="h-2 rounded-full bg-light-primary" style={{ width: `${preview.balancePct}%` }} />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between font-body text-body-sm">
                  <span className="text-light-on-surface">Regional Coverage (Sabah &amp; Sarawak)</span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      preview.regionalPct >= 75 ? 'text-pass' : 'text-high'
                    }`}
                  >
                    {preview.regionalPct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${preview.regionalPct >= 75 ? 'bg-pass' : 'bg-high'}`}
                    style={{ width: `${preview.regionalPct}%` }}
                  />
                </div>
              </div>
            </div>

            {!config.selectedAttributes.includes('state') ? (
              <div className="rounded-sm bg-high-container/70 border border-high/30 px-3.5 py-2.5 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-on-high-container text-title-md shrink-0" aria-hidden="true">
                  warning
                </span>
                <p className="font-body text-body-sm text-on-high-container text-pretty">
                  Sabah &amp; Sarawak applicants represent 5.4% (n = 640) of this slice. Consider enabling{' '}
                  <span className="font-mono text-mono-sm">state</span> stratification to prevent Peninsula-centric bias.
                </p>
              </div>
            ) : (
              <div className="rounded-sm bg-pass-container/70 border border-pass/30 px-3.5 py-2.5 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-on-pass-container text-title-md shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <p className="font-body text-body-sm text-on-pass-container text-pretty">
                  Regional stratification enabled: Sabah &amp; Sarawak coverage raised to 88%.
                </p>
              </div>
            )}
          </article>

          {/* Reproducibility & Seed Manifest */}
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Reproducibility Manifest</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Immutable after run creation (NFR-07)
                </p>
              </div>
              <span className="material-symbols-outlined text-light-secondary text-title-lg shrink-0" aria-hidden="true">
                fingerprint
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="seed-input" className="font-label text-label-sm text-light-on-surface-variant">
                  PRNG Seed (mulberry32)
                </label>
                <input
                  id="seed-input"
                  type="text"
                  value={config.seed}
                  onChange={(e) => onChangeConfig({ ...config, seed: e.target.value })}
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md tabular-nums text-light-on-surface px-3 py-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">Achieved Sample N</span>
                <div className="rounded-DEFAULT border border-light-outline-variant/60 bg-light-surface-container-low/80 font-mono text-mono-md tabular-nums text-light-on-surface px-3 py-2">
                  {preview.achievedN.toLocaleString('en-US')} rows
                </div>
              </div>
            </div>

            <div className="rounded-sm bg-light-surface-container-low/80 border border-light-outline-variant/50 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">Config Hash</span>
              <span className="font-mono text-mono-sm text-light-on-surface">{configHash}</span>
            </div>

            <footer className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/40">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Sample ID: <span className="font-mono text-mono-sm">smp_ccris_a1</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextSeed = String(20261205 + ((parseInt(config.seed, 10) + 7) % 997));
                  onChangeConfig({ ...config, seed: nextSeed });
                }}
                className="px-3.5 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
              >
                Generate Preview
              </button>
            </footer>
          </article>
        </div>
      </section>

      {/* Step 3: Strata & Small-Cell Suppression Preview Table */}
      <section aria-label="Sample preview table" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              3. Intersectional Strata Preview
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Per-group counts, population share, achieved power, and k-floor suppression markers (FR-SAMP-005).
            </p>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {preview.rows.length} strata shown · {preview.suppressedCount} suppressed
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/60">
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Stratum Key</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Sampled n</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Share (%)</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Achieved Power</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Status</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {preview.rows.map((row) => (
                <tr
                  key={row.key}
                  className={
                    row.suppressed
                      ? 'hatched-suppressed'
                      : 'hover:bg-light-surface-container-low/50 transition-colors duration-state-change'
                  }
                >
                  <td
                    className={`px-4 py-3.5 font-mono ${
                      row.suppressed ? 'text-light-on-surface-variant' : 'text-light-on-surface'
                    }`}
                  >
                    <span className="text-mono-md">{row.key}</span>
                  </td>
                  <td
                    className={`px-4 py-3.5 font-mono tabular-nums ${
                      row.suppressed ? 'text-light-on-surface-variant' : 'text-light-on-surface'
                    }`}
                  >
                    <span className="text-mono-md">{row.sampledN.toLocaleString('en-US')}</span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-light-on-surface-variant tabular-nums">
                    <span className="text-mono-md">{row.sharePct}%</span>
                  </td>
                  <td
                    className={`px-4 py-3.5 font-mono tabular-nums ${
                      row.suppressed ? 'text-light-on-surface-variant' : 'text-light-on-surface'
                    }`}
                  >
                    <span className="text-mono-md">{row.achievedPower.toFixed(2)}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {row.suppressed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-low-container text-on-low-container font-label">
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          visibility_off
                        </span>
                        <span className="text-label-sm">Suppressed (n &lt; {config.kFloor})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pass-container text-on-pass-container font-label">
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          check_circle
                        </span>
                        <span className="text-label-sm">Adequate</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};
