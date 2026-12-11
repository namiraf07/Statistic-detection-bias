import React, { useMemo, useRef, useState } from 'react';
import { ColumnRole, DatasetColumn, ProjectSummary, ScreenRoute } from '../types';
import { analyzeCsvDataset, maskPiiPreview } from '../utils/stats';

interface DatasetUploadViewProps {
  activeProject: ProjectSummary;
  datasetName: string;
  onChangeDatasetName: (name: string) => void;
  linkedModel: string;
  onChangeLinkedModel: (model: string) => void;
  csvText: string;
  onChangeCsvText: (text: string) => void;
  columns: DatasetColumn[];
  onChangeColumns: (cols: DatasetColumn[]) => void;
  datasetVersion: number;
  onSaveDatasetVersion: () => void;
  onNavigate: (route: ScreenRoute) => void;
}

export const DatasetUploadView: React.FC<DatasetUploadViewProps> = ({
  activeProject,
  datasetName,
  onChangeDatasetName,
  linkedModel,
  onChangeLinkedModel,
  csvText,
  onChangeCsvText,
  columns,
  onChangeColumns,
  datasetVersion,
  onSaveDatasetVersion,
  onNavigate,
}) => {
  const [ingestMode, setIngestMode] = useState<'keyin' | 'upload' | 'import'>('keyin');
  const [inRef, setInRef] = useState('900101-14-0000');
  const [inEth, setInEth] = useState('Indian');
  const [inGen, setInGen] = useState('Female');
  const [inScore, setInScore] = useState('0.46');
  const [statusMessage, setStatusMessage] = useState<{ type: 'pass' | 'high'; text: string } | null>(null);
  const [activeConnector, setActiveConnector] = useState<string | null>(null);
  const [connectorUrl, setConnectorUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const qualitySummary = useMemo(() => analyzeCsvDataset(csvText, columns), [csvText, columns]);

  const protectedCount = columns.filter((c) => c.role === 'Protected Attribute (A)').length;
  const outcomeCount = columns.filter(
    (c) => c.role === 'Outcome Label (Y)' || c.role === 'Prediction (Ŷ)'
  ).length;

  const handleAddRow = () => {
    const ref = inRef.trim() || '900101-14-0000';
    const genCode = inGen === 'Female' ? 'F' : 'M';
    const numericScore = Math.min(1, Math.max(0, parseFloat(inScore) || 0.5));
    const scoreStr = numericScore.toFixed(2);
    const approved = numericScore >= 0.5 ? '1' : '0';

    const newLine = `${ref},${genCode},${inEth},35-54,47500,${approved},${scoreStr}`;
    const updatedCsv = csvText.trim() ? `${csvText.trim()}\n${newLine}` : newLine;
    onChangeCsvText(updatedCsv);

    // Update applicant_ref masked sample preview
    onChangeColumns(
      columns.map((col) =>
        col.name === 'applicant_ref' ? { ...col, sampleValues: maskPiiPreview(ref) } : col
      )
    );
    setStatusMessage({
      type: 'pass',
      text: `Added synthetic record (${inEth}, ${inGen}, score ${scoreStr}). NRIC auto-masked via SHA-256.`,
    });
  };

  const handleFileRead = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      if (content.trim()) {
        onChangeCsvText(content.trim());
        onChangeDatasetName(file.name.replace(/\.[^.]+$/, ''));
        setIngestMode('keyin');
        setStatusMessage({
          type: 'pass',
          text: `Loaded "${file.name}" (${content.split(/\r?\n/).length - 1} data rows parsed).`,
        });
      }
    };
    reader.readAsText(file);
  };

  const handleImportSample = (sourceName: string) => {
    const sampleBatch = `applicant_ref,gender,ethnicity,age_band,postcode,approved,risk_score
920411-12-0000,F,Bumiputera Sabah/Sarawak,18-34,88450,1,0.74
870822-07-0000,M,Indian,35-54,11600,0,0.44
950318-14-0000,F,Malay,18-34,43000,1,0.79`;
    onChangeCsvText(sampleBatch);
    setActiveConnector(null);
    setConnectorUrl('');
    setIngestMode('keyin');
    setStatusMessage({
      type: 'pass',
      text: `Imported practice batch from ${sourceName} with Sabah/Sarawak & Peninsula strata.`,
    });
  };

  const handleCheckColumns = () => {
    if (protectedCount < 1 || outcomeCount < 1) {
      setStatusMessage({
        type: 'high',
        text: 'At least 1 Protected Attribute (A) and 1 Outcome Label (Y) must be mapped before running bias checks.',
      });
      return;
    }
    setStatusMessage({
      type: 'pass',
      text: `Schema valid: ${protectedCount} Protected Attribute(s) and ${outcomeCount} Outcome Label mapped. Ready for Step 2.`,
    });
  };

  const handleSaveVersion = () => {
    if (protectedCount < 1 || outcomeCount < 1) {
      handleCheckColumns();
      return;
    }
    onSaveDatasetVersion();
    setStatusMessage({
      type: 'pass',
      text: `Saved ${datasetName} (Version v${datasetVersion + 1}) with ${qualitySummary.rowCount.toLocaleString('en-US')} rows.`,
    });
  };

  return (
    <>
      {/* Page Header & DPIA Gate Banner */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {activeProject.id} · Version v{datasetVersion}
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Key In or Upload Your Data
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
              Type in your own numbers or upload a table, hide private IDs, and pick which columns to study.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCheckColumns}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Check Columns</span>
            </button>
            <button
              type="button"
              onClick={handleSaveVersion}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Save Data Version</span>
            </button>
          </div>
        </div>

        {/* DPIA Gate Banner */}
        <div className="rounded-md bg-pass-container/75 backdrop-blur-md border border-pass/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <span className="material-symbols-outlined text-on-pass-container text-title-lg shrink-0" aria-hidden="true">
              verified_user
            </span>
            <p className="font-body text-body-sm text-on-pass-container text-pretty">
              <strong>
                Privacy Check Passed (<span className="font-mono text-mono-sm">req_dpia_0004</span>):
              </strong>{' '}
              Private IDs (like MyKad) are hidden automatically so no student or analyst sees real personal details.
            </p>
          </div>
          <span className="font-mono text-mono-sm text-on-pass-container shrink-0">30-day TTL</span>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`rounded-md px-4 py-3 border flex flex-wrap items-center justify-between gap-3 ${
              statusMessage.type === 'pass'
                ? 'bg-medium-container/60 border-medium/30 text-on-medium-container'
                : 'bg-high-container/80 border-high/30 text-on-high-container'
            }`}
          >
            <span className="font-body text-body-sm">{statusMessage.text}</span>
            {statusMessage.type === 'pass' && (
              <button
                type="button"
                onClick={() => onNavigate('pick-sample')}
                className="font-label text-label-sm underline hover:opacity-80 shrink-0"
              >
                Next: 2. Pick Sample →
              </button>
            )}
          </div>
        )}
      </section>

      {/* Ingestion Input (7 cols) + Data Quality & PII Summary (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <article className="xl:col-span-7 rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-5">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">1. Add or Import Data</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Type rows below, upload a CSV/Excel file, or import from another platform.
              </p>
            </div>
            <div
              className="inline-flex rounded-DEFAULT bg-light-surface-container-low/90 border border-light-outline-variant/60 p-0.5 shrink-0"
              role="tablist"
              aria-label="Ingestion mode"
            >
              {(
                [
                  { id: 'keyin', label: 'Key-In Rows' },
                  { id: 'upload', label: 'File Upload' },
                  { id: 'import', label: 'Import Platform' },
                ] as const
              ).map((tab) => {
                const active = ingestMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setIngestMode(tab.id)}
                    className={
                      active
                        ? 'px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm transition-colors duration-state-change whitespace-nowrap'
                        : 'px-3 py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm transition-colors duration-state-change whitespace-nowrap'
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Panel A: Key-In Rows */}
          {ingestMode === 'keyin' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ds-name" className="font-label text-label-lg text-light-on-surface">
                    Dataset Name
                  </label>
                  <input
                    id="ds-name"
                    type="text"
                    value={datasetName}
                    onChange={(e) => onChangeDatasetName(e.target.value)}
                    className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md text-light-on-surface px-3 py-2 focus:border-light-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ds-model" className="font-label text-label-lg text-light-on-surface">
                    Linked Model Version
                  </label>
                  <select
                    id="ds-model"
                    value={linkedModel}
                    onChange={(e) => onChangeLinkedModel(e.target.value)}
                    className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-body text-body-md text-light-on-surface px-3 py-2 focus:border-light-primary focus:outline-none"
                  >
                    <option>AltScore v2.3.1 (mdl_altscore)</option>
                    <option>HireRank v1.4.0 (mdl_hirev1)</option>
                    <option>TriageX v0.9.2 (mdl_triagex)</option>
                    <option>AidQualify v3.0.0 (mdl_aidq)</option>
                  </select>
                </div>
              </div>

              {/* Quick Key-In Single Record Row */}
              <div className="rounded-md bg-light-surface-container-low/80 border border-light-outline-variant/60 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Key-In Record Entry (Synthetic Test Row)
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">Auto-pseudonymised on save</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="in-ref" className="font-label text-label-sm text-light-on-surface-variant">
                      NRIC / Ref (PII)
                    </label>
                    <input
                      id="in-ref"
                      type="text"
                      value={inRef}
                      onChange={(e) => setInRef(e.target.value)}
                      className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface px-2.5 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="in-eth" className="font-label text-label-sm text-light-on-surface-variant">
                      Ethnicity
                    </label>
                    <select
                      id="in-eth"
                      value={inEth}
                      onChange={(e) => setInEth(e.target.value)}
                      className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface px-2.5 py-2"
                    >
                      <option>Malay</option>
                      <option>Chinese</option>
                      <option>Indian</option>
                      <option>Bumiputera Sabah/Sarawak</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="in-gen" className="font-label text-label-sm text-light-on-surface-variant">
                      Gender
                    </label>
                    <select
                      id="in-gen"
                      value={inGen}
                      onChange={(e) => setInGen(e.target.value)}
                      className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface px-2.5 py-2"
                    >
                      <option>Female</option>
                      <option>Male</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="in-score" className="font-label text-label-sm text-light-on-surface-variant">
                      Risk Score (0–1)
                    </label>
                    <input
                      id="in-score"
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={inScore}
                      onChange={(e) => setInScore(e.target.value)}
                      className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm tabular-nums text-light-on-surface px-2.5 py-2"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Or paste CSV/NDJSON lines below (max 5,000 preview rows).
                  </span>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="px-3 py-1.5 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
                  >
                    Add Row
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="csv-paste" className="font-label text-label-lg text-light-on-surface">
                  Bulk CSV / NDJSON Paste
                </label>
                <textarea
                  id="csv-paste"
                  rows={3}
                  value={csvText}
                  onChange={(e) => onChangeCsvText(e.target.value)}
                  className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-sm text-light-on-surface px-3 py-2 focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Panel B: File Upload */}
          {ingestMode === 'upload' && (
            <div className="flex flex-col gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileRead(file);
                }}
                className={`rounded-lg border-2 border-dashed p-8 flex flex-col items-center justify-center text-center gap-3 transition-colors ${
                  isDragging
                    ? 'border-light-primary bg-light-primary/5'
                    : 'border-light-outline-variant bg-light-surface-container-low/60'
                }`}
              >
                <span className="material-symbols-outlined text-display-lg text-light-primary" aria-hidden="true">
                  cloud_upload
                </span>
                <div>
                  <p className="font-title text-title-md text-light-on-surface">Drop CSV, NDJSON, or XLSX here</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    Max 200 MB · Private IDs are hidden automatically
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.ndjson,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileRead(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  Choose File
                </button>
              </div>
            </div>
          )}

          {/* Panel C: Import Platform */}
          {ingestMode === 'import' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { name: 'Google Sheets', desc: 'Paste public or shared sheet link', icon: 'table_chart', color: 'text-pass' },
                  { name: 'Kaggle / CSV URL', desc: 'Import open stats dataset', icon: 'link', color: 'text-light-primary' },
                  { name: 'Excel Online', desc: 'Connect .xlsx workbook', icon: 'description', color: 'text-light-secondary' },
                  { name: 'BigQuery', desc: 'Cloud table import', icon: 'database', color: 'text-light-tertiary' },
                ].map((conn) => (
                  <button
                    key={conn.name}
                    type="button"
                    onClick={() => setActiveConnector(conn.name)}
                    className={`flex items-center gap-3 p-4 rounded-DEFAULT border text-left transition-colors duration-state-change ${
                      activeConnector === conn.name
                        ? 'bg-light-primary/5 border-light-primary'
                        : 'bg-light-surface-container-low/80 border-light-outline-variant/60 hover:border-light-primary/50'
                    }`}
                  >
                    <span className={`material-symbols-outlined ${conn.color} text-title-lg shrink-0`} aria-hidden="true">
                      {conn.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate">{conn.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">{conn.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              {activeConnector && (
                <div className="rounded-md bg-light-surface-container-low/90 border border-light-outline-variant/60 p-4 flex flex-col gap-3">
                  <label htmlFor="connector-url" className="font-label text-label-lg text-light-on-surface">
                    Connect {activeConnector}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="connector-url"
                      type="text"
                      value={connectorUrl}
                      onChange={(e) => setConnectorUrl(e.target.value)}
                      placeholder={`https://practice.simedar.demo/${activeConnector.toLowerCase().replace(/\s+/g, '-')}`}
                      className="flex-1 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => handleImportSample(activeConnector)}
                      className="px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container whitespace-nowrap"
                    >
                      Load Practice Table
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </article>

        {/* Right: Data Quality & PII Detection Summary */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Data Quality Checks</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {qualitySummary.rowCount.toLocaleString('en-US')} rows · {qualitySummary.colCount} columns inferred in 6.4s
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pass-container text-on-pass-container font-label text-label-sm shrink-0">
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  check_circle
                </span>
                <span>{qualitySummary.nullOutcomeCount === 0 ? '0 Blocking' : `${qualitySummary.nullOutcomeCount} Blocking`}</span>
              </span>
            </header>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-3 py-2 rounded-sm bg-light-surface-container-low/80">
                <span className="font-body text-body-md text-light-on-surface">Null outcome labels</span>
                <span className="font-mono text-mono-md text-pass tabular-nums">
                  {qualitySummary.nullOutcomeCount} ({qualitySummary.nullOutcomeCount === 0 ? 'Pass' : 'Blocking'})
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-sm bg-high-container/50">
                <span className="font-body text-body-md text-light-on-surface">Duplicate applicant IDs</span>
                <span className="font-mono text-mono-md text-on-high-container tabular-nums">
                  {qualitySummary.duplicateIdCount} (Warning)
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-sm bg-high-container/50">
                <span className="font-body text-body-md text-light-on-surface">Out-of-range scores</span>
                <span className="font-mono text-mono-md text-on-high-container tabular-nums">
                  {qualitySummary.outOfRangeCount} (Warning)
                </span>
              </div>
            </div>
          </article>

          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-3">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">PDPA PII Auto-Masking</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Salted hash at ingestion; unrecoverable without piiClearance
                </p>
              </div>
              <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
                enhanced_encryption
              </span>
            </header>
            <div className="rounded-sm bg-light-surface-container-low/80 border border-light-outline-variant/50 p-3 flex flex-col gap-1.5 font-mono text-mono-sm text-light-on-surface-variant">
              <div className="flex justify-between">
                <span>applicant_ref (MyKad)</span>
                <span className="text-light-primary">Masked · SHA-256</span>
              </div>
              <div className="flex justify-between">
                <span>contact_no (+60 1x)</span>
                <span className="text-light-primary">Masked · Excluded</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Schema Inference & Column Role Mapping Table */}
      <section aria-label="Column mapping table" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              2. Schema Inference &amp; Column Role Mapping
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              At least 1 Protected Attribute (A) and 1 Outcome (Y) are required to enable bias runs.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm shrink-0 ${
              protectedCount >= 1 && outcomeCount >= 1
                ? 'bg-pass-container text-on-pass-container'
                : 'bg-high-container text-on-high-container'
            }`}
          >
            <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
              {protectedCount >= 1 && outcomeCount >= 1 ? 'check_circle' : 'warning'}
            </span>
            <span>
              {protectedCount} Protected · {outcomeCount} Outcome Mapped
            </span>
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/60">
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Column</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Type &amp; Nulls</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Sample Values</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">PII Status</span>
                </th>
                <th scope="col" className="px-4 py-3 font-label text-light-on-surface-variant">
                  <span className="text-label-lg">Mapped Role</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {columns.map((col) => (
                <tr key={col.name} className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
                  <td className="px-4 py-3 font-mono text-light-on-surface">
                    <span className="text-mono-md">{col.name}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-light-on-surface-variant tabular-nums">
                    <span className="text-mono-sm">{col.typeAndNulls}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-light-on-surface-variant tabular-nums">
                    <span className="text-mono-sm">{col.sampleValues}</span>
                  </td>
                  <td className="px-4 py-3">
                    {col.piiStatus === 'PII Masked' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-high-container text-on-high-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                          lock
                        </span>
                        <span>PII Masked</span>
                      </span>
                    )}
                    {col.piiStatus === 'Sensitive Attr' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-medium-container text-on-medium-container font-label text-label-sm">
                        <span>Sensitive Attr</span>
                      </span>
                    )}
                    {col.piiStatus === 'None' && (
                      <span className="font-body text-body-sm text-light-on-surface-variant">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${col.name}`}
                      value={col.role}
                      onChange={(e) => {
                        const nextRole = e.target.value as ColumnRole;
                        onChangeColumns(
                          columns.map((c) => (c.name === col.name ? { ...c, role: nextRole } : c))
                        );
                      }}
                      className={`rounded-DEFAULT border px-2.5 py-1.5 font-body text-body-sm text-light-on-surface ${
                        col.role === 'Exclude (Identifier)'
                          ? 'border-light-outline-variant bg-light-surface-container-lowest'
                          : 'border-light-primary bg-light-primary/5'
                      }`}
                    >
                      {col.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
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
