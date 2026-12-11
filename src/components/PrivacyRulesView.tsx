import React from 'react';
import { ScreenRoute } from '../types';

interface PrivacyRulesViewProps {
  kFloor: number;
  onNavigate: (route: ScreenRoute) => void;
}

export const PrivacyRulesView: React.FC<PrivacyRulesViewProps> = ({ kFloor, onNavigate }) => {
  return (
    <>
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
            Privacy &amp; Fairness Rules
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
            PDPA safeguards, k-anonymity small-cell suppression, and MOSTI AIGE / BNM FEAT policy thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
        >
          <span className="font-label text-label-lg">Back to Overview</span>
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">PDPA PII Auto-Masking</h2>
            <span className="material-symbols-outlined text-light-primary text-title-lg" aria-hidden="true">
              enhanced_encryption
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Direct identifiers such as MyKad / NRIC (<span className="font-mono text-mono-sm">applicant_ref</span>) and
            phone numbers are hashed with a per-tenant salt at ingestion (<span className="font-mono text-mono-sm">SHA-256</span>)
            and excluded from model scoring features.
          </p>
          <div className="rounded-sm bg-pass-container/70 border border-pass/30 px-3 py-2 font-mono text-mono-sm text-on-pass-container">
            DPIA Gate: req_dpia_0004 · Active · 30-day TTL
          </div>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">Small-Cell Suppression (k-Floor)</h2>
            <span className="material-symbols-outlined text-light-secondary text-title-lg" aria-hidden="true">
              visibility_off
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Intersectional subgroups with fewer than <span className="font-mono text-mono-sm">n &lt; {kFloor}</span>{' '}
            people are visually hatched and suppressed in both sample previews and bias heatmaps—never silently omitted
            or merged into an &quot;Other&quot; bucket.
          </p>
          <div className="rounded-sm hatched-suppressed border border-light-outline-variant px-3 py-2 font-mono text-mono-sm text-light-on-surface-variant">
            Current active floor: k = {kFloor}
          </div>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">MOSTI AIGE &amp; BNM FEAT Thresholds</h2>
            <span className="material-symbols-outlined text-light-primary text-title-lg" aria-hidden="true">
              policy
            </span>
          </div>
          <ul className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface">
            <li className="flex justify-between py-1 border-b border-light-outline-variant/40">
              <span>Disparate Impact (M1, 4/5 Rule)</span>
              <span className="font-mono text-mono-sm">DI ≥ 0.80</span>
            </li>
            <li className="flex justify-between py-1 border-b border-light-outline-variant/40">
              <span>Statistical Parity Diff (M2)</span>
              <span className="font-mono text-mono-sm">|SPD| ≤ 0.10</span>
            </li>
            <li className="flex justify-between py-1 border-b border-light-outline-variant/40">
              <span>Equal Opportunity / Odds (M3/M4)</span>
              <span className="font-mono text-mono-sm">|EOD| ≤ 0.10</span>
            </li>
            <li className="flex justify-between py-1">
              <span>Proxy Feature Risk (M9)</span>
              <span className="font-mono text-mono-sm">AUC &lt; 0.70</span>
            </li>
          </ul>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">Segregation of Duties (SoD-1)</h2>
            <span className="material-symbols-outlined text-light-tertiary text-title-lg" aria-hidden="true">
              verified_user
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Analysts who configure datasets and remediation plans cannot self-approve final closure. Only an independent{' '}
            <strong>Stats Reviewer</strong> can move a finding to <strong>Verified</strong> sign-off.
          </p>
        </article>
      </section>
    </>
  );
};
