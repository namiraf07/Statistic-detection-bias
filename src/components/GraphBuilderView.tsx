import React, { useMemo, useState } from 'react';
import { GraphReportItem, ProjectSummary } from '../types';

interface GraphBuilderViewProps {
  activeProject: ProjectSummary;
  achievedSampleN: number;
  reportItems: GraphReportItem[];
  onAddToReport: (item: GraphReportItem) => void;
}

interface BarDatum {
  name: string;
  val: number;
  ciLow: number;
  ciHigh: number;
  n: string;
  nRaw: number;
  color: string;
}

const CHART_DATASETS: Record<
  'ethnicity' | 'gender' | 'income',
  {
    label: string;
    target: string;
    targetVal: number;
    bars: BarDatum[];
    guide: string;
  }
> = {
  ethnicity: {
    label: 'Ethnicity',
    target: '62.4%',
    targetVal: 62.4,
    bars: [
      { name: 'Chinese', val: 78, ciLow: 75, ciHigh: 81, n: '61,160', nRaw: 61160, color: '#003441' },
      { name: 'Malay', val: 69, ciLow: 66, ciHigh: 72, n: '52,400', nRaw: 52400, color: '#46617C' },
      { name: 'Indian', val: 55, ciLow: 51, ciHigh: 59, n: '8,420', nRaw: 8420, color: '#93000A' },
    ],
    guide:
      'The Indian bar (55%) sits below the green dashed fairness target line (62.4%, which is 80% of the Chinese reference bar at 78%). Because the 95% confidence whisker is narrow (n = 8,420 is a large sample), this gap is unlikely to be random luck.',
  },
  gender: {
    label: 'Gender',
    target: '60.8%',
    targetVal: 60.8,
    bars: [
      { name: 'Male', val: 76, ciLow: 74, ciHigh: 78, n: '64,200', nRaw: 64200, color: '#003441' },
      { name: 'Female', val: 65, ciLow: 62, ciHigh: 68, n: '57,780', nRaw: 57780, color: '#46617C' },
    ],
    guide:
      'Female applicants (65%) are above the 80% fairness target line (60.8% of the Male rate at 76%), so overall approval passes the 80% rule.',
  },
  income: {
    label: 'Income Band',
    target: '64.0%',
    targetVal: 64.0,
    bars: [
      { name: 'T20', val: 80, ciLow: 77, ciHigh: 83, n: '24,100', nRaw: 24100, color: '#003441' },
      { name: 'M40', val: 72, ciLow: 69, ciHigh: 75, n: '56,300', nRaw: 56300, color: '#46617C' },
      { name: 'B40', val: 58, ciLow: 55, ciHigh: 61, n: '41,580', nRaw: 41580, color: '#93000A' },
    ],
    guide:
      'The B40 group (58%) sits below the 64.0% target line compared to T20 (80%). Next step: check if income or postcode is acting as a proxy.',
  },
};

export const GraphBuilderView: React.FC<GraphBuilderViewProps> = ({
  activeProject,
  achievedSampleN,
  reportItems,
  onAddToReport,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'hist' | 'range'>('bar');
  const [xAxis, setXAxis] = useState<'ethnicity' | 'gender' | 'income'>('ethnicity');
  const [yAxis, setYAxis] = useState<'approval' | 'sample'>('approval');
  const [showTarget, setShowTarget] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const d = CHART_DATASETS[xAxis];
  const isSample = yAxis === 'sample';
  const showTargetLine = !isSample && showTarget;
  const targetY = Math.round(230 - (d.targetVal / 100) * 200);

  const chartTitle = `${isSample ? 'Sample Size (n) by ' : 'Approval Rate by '}${d.label}${isSample ? '' : ' (%)'}`;

  const guideText = useMemo(() => {
    if (isSample) {
      return 'This view compares how many people (n) are in each group. Larger groups have narrower 95% confidence ranges.';
    }
    if (chartType === 'hist') {
      return `Histogram view splits predicted risk scores across ${d.label} buckets (0.0–1.0). Look for right-shifted peaks indicating higher pass-score concentration.`;
    }
    return d.guide;
  }, [isSample, chartType, d]);

  const xs = d.bars.length === 2 ? [170, 350] : [110, 240, 370];

  const handleCopySummary = async () => {
    const summaryText = `${chartTitle} (${activeProject.datasetId}, n = ${achievedSampleN.toLocaleString('en-US')}): ${guideText}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setActionToast('Plain-English statistical summary copied to clipboard.');
    } catch {
      setActionToast('Summary ready: ' + chartTitle);
    }
  };

  const handleAddToReport = () => {
    onAddToReport({
      id: `fig_${Date.now()}`,
      title: chartTitle,
      chartType,
      xAxis,
      yAxis,
      showTarget,
      summary: guideText,
      createdAt: '11 Dec 2026',
    });
    setActionToast(`Added "${chartTitle}" to your fairness report (${reportItems.length + 1} figures queued).`);
  };

  return (
    <>
      {/* Page Heading */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
            Simple Stats Graph Builder
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
            Pick a chart type and columns from{' '}
            <span className="font-mono text-mono-md text-light-on-surface">{activeProject.datasetId}</span> to see group
            differences clearly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low transition-colors duration-state-change shrink-0 whitespace-nowrap"
          >
            <span className="font-label text-label-lg">Copy Summary</span>
          </button>
          <button
            type="button"
            onClick={handleAddToReport}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
          >
            <span className="font-label text-label-lg">Add to Report</span>
          </button>
        </div>
      </section>

      {actionToast && (
        <div
          role="status"
          className="rounded-md bg-pass-container/75 border border-pass/30 px-4 py-2.5 font-body text-body-sm text-on-pass-container"
        >
          {actionToast}
        </div>
      )}

      {/* Controls + Chart Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Chart Controls (4 cols) */}
        <article className="xl:col-span-4 rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-5">
          <header>
            <h2 className="font-headline text-headline-md text-light-on-surface">1. Pick Your Chart</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
              Choose what you want to compare.
            </p>
          </header>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Chart Type</span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Chart type">
                {(
                  [
                    { id: 'bar', label: 'Bar Chart' },
                    { id: 'hist', label: 'Histogram' },
                    { id: 'range', label: '95% Range' },
                  ] as const
                ).map((ct) => {
                  const active = chartType === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setChartType(ct.id)}
                      className={
                        active
                          ? 'px-3 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm whitespace-nowrap'
                          : 'px-3 py-2 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant/60 text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap'
                      }
                    >
                      {ct.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="x-axis-select" className="font-label text-label-lg text-light-on-surface">
                Group to Compare (X-Axis)
              </label>
              <select
                id="x-axis-select"
                value={xAxis}
                onChange={(e) => setXAxis(e.target.value as 'ethnicity' | 'gender' | 'income')}
                className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-body text-body-md text-light-on-surface px-3 py-2"
              >
                <option value="ethnicity">Ethnicity (Malay, Chinese, Indian)</option>
                <option value="gender">Gender (Female, Male)</option>
                <option value="income">Income Band (B40, M40, T20)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="y-axis-select" className="font-label text-label-lg text-light-on-surface">
                Number to Measure (Y-Axis)
              </label>
              <select
                id="y-axis-select"
                value={yAxis}
                onChange={(e) => setYAxis(e.target.value as 'approval' | 'sample')}
                className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-body text-body-md text-light-on-surface px-3 py-2"
              >
                <option value="approval">Approval Rate (%)</option>
                <option value="sample">Sample Size (n)</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2.5 pt-2 border-t border-light-outline-variant/40 cursor-pointer">
              <input
                type="checkbox"
                checked={showTarget}
                onChange={(e) => setShowTarget(e.target.checked)}
                className="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-label text-label-lg text-light-on-surface">Show 80% fairness target line</span>
            </label>
          </div>
        </article>

        {/* Right: Live SVG Chart & Student Takeaway (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-6 shadow-sm flex flex-col gap-5">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">{chartTitle}</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Error whiskers show the 95% confidence range (how sure we are about each bar).
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                n = {achievedSampleN.toLocaleString('en-US')} sample
              </span>
            </header>

            <div className="relative w-full rounded-md bg-light-surface-container-low/60 border border-light-outline-variant/50 p-4">
              <svg viewBox="0 0 640 285" className="w-full h-auto" role="img" aria-label={chartTitle}>
                {/* Grid lines */}
                {[30, 85, 140, 195].map((gy) => (
                  <line
                    key={gy}
                    x1="80"
                    y1={gy}
                    x2="600"
                    y2={gy}
                    stroke="#C0C8CB"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                ))}
                <line x1="80" y1="230" x2="600" y2="230" stroke="#70787C" strokeWidth="1.5" />

                {/* Y-axis labels */}
                {[
                  { y: 34, label: isSample ? '75k' : '100%' },
                  { y: 89, label: isSample ? '56k' : '75%' },
                  { y: 144, label: isSample ? '38k' : '50%' },
                  { y: 199, label: isSample ? '19k' : '25%' },
                  { y: 234, label: '0' },
                ].map((tick) => (
                  <text
                    key={tick.y}
                    x="68"
                    y={tick.y}
                    textAnchor="end"
                    fill="#40484B"
                    fontSize="12"
                    fontFamily="Red Hat Mono"
                  >
                    {tick.label}
                  </text>
                ))}

                {/* 80% Target Line */}
                {showTargetLine && (
                  <>
                    <line
                      x1="80"
                      y1={targetY}
                      x2="600"
                      y2={targetY}
                      stroke="#065F46"
                      strokeDasharray="6 4"
                      strokeWidth="2"
                    />
                    <text
                      x="596"
                      y={targetY - 6}
                      textAnchor="end"
                      fill="#065F46"
                      fontSize="11"
                      fontFamily="Instrument Sans"
                      fontWeight="600"
                    >
                      Fairness Target ({d.target})
                    </text>
                  </>
                )}

                {/* Dynamic Bars / Histogram / Range */}
                {d.bars.map((b, i) => {
                  const x = xs[i];
                  const pct = isSample ? Math.min(90, Math.round(b.nRaw / 750)) : b.val;
                  const h = Math.round((pct / 100) * 200);
                  const y = 230 - h;
                  const yLow = 230 - Math.round(((isSample ? pct - 3 : b.ciLow) / 100) * 200);
                  const yHigh = 230 - Math.round(((isSample ? pct + 3 : b.ciHigh) / 100) * 200);
                  const isHovered = hoveredIdx === i;

                  return (
                    <g
                      key={b.name}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {chartType === 'range' ? (
                        <>
                          <line
                            x1={x + 42}
                            y1={yHigh}
                            x2={x + 42}
                            y2={yLow}
                            stroke={b.color}
                            strokeWidth="3.5"
                          />
                          <line
                            x1={x + 32}
                            y1={yHigh}
                            x2={x + 52}
                            y2={yHigh}
                            stroke={b.color}
                            strokeWidth="2"
                          />
                          <line
                            x1={x + 32}
                            y1={yLow}
                            x2={x + 52}
                            y2={yLow}
                            stroke={b.color}
                            strokeWidth="2"
                          />
                          <circle cx={x + 42} cy={y} r={isHovered ? 9 : 7} fill={b.color} />
                        </>
                      ) : chartType === 'hist' ? (
                        <>
                          {[0.55, 0.85, 1.0, 0.72].map((mult, bucketIdx) => {
                            const bh = Math.max(8, Math.round(h * mult));
                            const by = 230 - bh;
                            return (
                              <rect
                                key={bucketIdx}
                                x={x + bucketIdx * 21}
                                y={by}
                                width="18"
                                height={bh}
                                rx="3"
                                fill={b.color}
                                opacity={isHovered ? 1 : 0.72 + bucketIdx * 0.07}
                              />
                            );
                          })}
                        </>
                      ) : (
                        <>
                          <rect
                            x={x}
                            y={y}
                            width="84"
                            height={h}
                            rx="6"
                            fill={b.color}
                            opacity={isHovered ? 0.92 : 1}
                          />
                          <line
                            x1={x + 42}
                            y1={yHigh}
                            x2={x + 42}
                            y2={yLow}
                            stroke="#191C1D"
                            strokeWidth="2"
                          />
                          <line
                            x1={x + 36}
                            y1={yHigh}
                            x2={x + 48}
                            y2={yHigh}
                            stroke="#191C1D"
                            strokeWidth="1.5"
                          />
                          <line
                            x1={x + 36}
                            y1={yLow}
                            x2={x + 48}
                            y2={yLow}
                            stroke="#191C1D"
                            strokeWidth="1.5"
                          />
                        </>
                      )}

                      <text
                        x={x + 42}
                        y={Math.min(y, yHigh) - 10}
                        textAnchor="middle"
                        fill={b.color === '#93000A' ? '#93000A' : '#191C1D'}
                        fontSize="13"
                        fontFamily="Red Hat Mono"
                        fontWeight="600"
                      >
                        {isSample ? b.n : `${b.val}%`}
                      </text>
                      <text
                        x={x + 42}
                        y="252"
                        textAnchor="middle"
                        fill="#191C1D"
                        fontSize="13"
                        fontFamily="Instrument Sans"
                        fontWeight="600"
                      >
                        {b.name}
                      </text>
                      <text
                        x={x + 42}
                        y="268"
                        textAnchor="middle"
                        fill="#40484B"
                        fontSize="11"
                        fontFamily="Red Hat Mono"
                      >
                        n = {b.n}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {hoveredIdx !== null && d.bars[hoveredIdx] && (
                <div className="mt-2 px-3 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant/60 font-mono text-mono-sm text-light-on-surface flex items-center justify-between">
                  <span>
                    {d.bars[hoveredIdx].name}:{' '}
                    {isSample ? `n = ${d.bars[hoveredIdx].n}` : `${d.bars[hoveredIdx].val}% approval`}
                  </span>
                  {!isSample && (
                    <span className="text-light-on-surface-variant">
                      95% CI [{d.bars[hoveredIdx].ciLow}%, {d.bars[hoveredIdx].ciHigh}%]
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Beginner Student Plain-English Takeaway */}
            <div className="rounded-md bg-light-surface-container-low/90 border border-light-outline-variant/60 p-4 flex items-start gap-3">
              <span className="material-symbols-outlined text-light-primary text-title-lg shrink-0" aria-hidden="true">
                school
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-lg text-light-on-surface">
                  What This Graph Shows (Beginner Guide)
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">{guideText}</p>
              </div>
            </div>
          </article>

          {reportItems.length > 0 && (
            <article className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 p-5 shadow-sm flex flex-col gap-3">
              <h3 className="font-title text-title-md text-light-on-surface">
                Queued Report Figures ({reportItems.length})
              </h3>
              <div className="flex flex-col gap-2">
                {reportItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-sm bg-light-surface-container-low/80 border border-light-outline-variant/50 px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate">{item.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">{item.summary}</p>
                    </div>
                    <span className="font-mono text-mono-sm text-light-primary shrink-0 uppercase">{item.chartType}</span>
                  </div>
                ))}
              </div>
            </article>
          )}
        </div>
      </section>
    </>
  );
};
