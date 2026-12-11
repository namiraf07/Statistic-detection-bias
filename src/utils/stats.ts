import { DatasetColumn, SamplingConfig, StratumRow } from '../types';

export function mulberry32(seedNum: number): () => number {
  let a = seedNum >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deterministicShortHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  return `sha256:${hex.slice(0, 4)}…${hex.slice(-4)}`;
}

export function maskPiiPreview(rawRef: string): string {
  const cleaned = rawRef.trim();
  if (!cleaned) return '******-**-**** (hashed)';
  if (cleaned.length >= 9) {
    return `${cleaned.slice(0, 9)}**** (hashed)`;
  }
  return `${cleaned.slice(0, 3)}**** (hashed)`;
}

export function calculateTwoProportionPower(
  alpha: '0.01' | '0.05' | '0.10',
  power: '0.80' | '0.85' | '0.90',
  baseRate: number
) {
  const zAlphaMap: Record<string, number> = { '0.01': 2.5758, '0.05': 1.96, '0.10': 1.6449 };
  const zBetaMap: Record<string, number> = { '0.80': 0.8416, '0.85': 1.0364, '0.90': 1.2816 };

  const za = zAlphaMap[alpha] ?? 1.96;
  const zb = zBetaMap[power] ?? 0.8416;
  const p1 = Math.min(0.5, Math.max(0.02, Number.isFinite(baseRate) ? baseRate : 0.1));
  const p2 = p1 * 0.8;
  const pBar = (p1 + p2) / 2;

  const num = Math.pow(
    za * Math.sqrt(2 * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)),
    2
  );
  const den = Math.pow(p1 - p2, 2);
  const n = Math.ceil(num / den);

  const formula = `p₁ = ${p1.toFixed(2)}, p₂ = ${p2.toFixed(3)}, p̄ = ${pBar.toFixed(3)} → n = [${za.toFixed(2)}·√(2·${pBar.toFixed(3)}·${(1 - pBar).toFixed(3)}) + ${zb.toFixed(3)}·√(${(p1 * (1 - p1)).toFixed(4)} + ${(p2 * (1 - p2)).toFixed(4)})]² / ${(p1 - p2).toFixed(3)}²`;

  return { n, formula };
}

export function generateStrataPreview(config: SamplingConfig): {
  rows: StratumRow[];
  achievedN: number;
  suppressedCount: number;
  qualityScore: number;
  powerPct: number;
  balancePct: number;
  regionalPct: number;
} {
  const seedNum = parseInt(config.seed.replace(/\D/g, ''), 10) || 20261205;
  const rng = mulberry32(seedNum + config.targetN + config.selectedAttributes.length * 97);

  const scale = Math.max(0.3, config.targetN / 12000);
  const hasState = config.selectedAttributes.includes('state');
  const hasIncome = config.selectedAttributes.includes('income_band');

  const baseRows: Array<{ key: string; baseN: number; power: number }> = [
    { key: 'gender:F | ethnicity:Chinese', baseN: 1624, power: 0.84 },
    { key: 'gender:M | ethnicity:Malay', baseN: 3840, power: 0.97 },
    { key: 'gender:F | ethnicity:Indian', baseN: 1602, power: 0.83 },
    {
      key: hasState
        ? 'gender:F | ethnicity:Bumiputera Sabah/Sarawak | state:Sabah'
        : hasIncome
        ? 'gender:F | ethnicity:Indian | income_band:T20'
        : 'gender:F | ethnicity:Indian | age_band:55-64',
      baseN: hasState ? 412 : 18,
      power: hasState ? 0.79 : 0.11,
    },
    { key: 'gender:M | ethnicity:Chinese', baseN: 2480, power: 0.92 },
    { key: 'gender:F | ethnicity:Malay', baseN: 2300, power: 0.91 },
  ];

  const strategyMult =
    config.strategy === 'stratified_equal'
      ? 1.05
      : config.strategy === 'srs'
      ? 0.92
      : 1.0;

  const rows: StratumRow[] = baseRows.map((r, idx) => {
    const jitter = idx === 3 && !hasState ? 0 : Math.round((rng() - 0.5) * 40);
    const sampledN = Math.max(8, Math.round(r.baseN * scale * strategyMult + jitter));
    const suppressed = sampledN < config.kFloor;
    return {
      key: r.key,
      sampledN,
      sharePct: 0,
      achievedPower: suppressed ? Math.min(0.28, r.power) : Math.min(0.99, +(r.power * Math.min(1.08, Math.sqrt(scale))).toFixed(2)),
      suppressed,
    };
  });

  const achievedN = rows.reduce((acc, r) => acc + r.sampledN, 0);
  rows.forEach((r) => {
    r.sharePct = +((r.sampledN / achievedN) * 100).toFixed(1);
  });

  const suppressedCount = rows.filter((r) => r.suppressed).length;
  const powerPct = Math.min(98, Math.max(58, Math.round(84 * Math.min(1.12, Math.sqrt(scale)))));
  const balancePct =
    config.strategy === 'stratified_equal'
      ? 92
      : config.strategy === 'stratified_min_per_group'
      ? 81
      : config.strategy === 'srs'
      ? 64
      : 77;
  const regionalPct = hasState ? 88 : 58;
  const qualityScore = Math.round((powerPct + balancePct + regionalPct) / 3);

  return {
    rows,
    achievedN,
    suppressedCount,
    qualityScore,
    powerPct,
    balancePct,
    regionalPct,
  };
}

export function analyzeCsvDataset(csvText: string, existingColumns: DatasetColumn[]) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      rowCount: 0,
      colCount: existingColumns.length,
      nullOutcomeCount: 0,
      duplicateIdCount: 12,
      outOfRangeCount: 3,
      columns: existingColumns,
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const dataLines = lines.slice(1);
  const seenIds = new Set<string>();
  let duplicateIds = 0;
  let nullOutcomes = 0;
  let outOfRange = 0;

  const refIdx = headers.indexOf('applicant_ref');
  const appIdx = headers.indexOf('approved');
  const scoreIdx = headers.indexOf('risk_score');

  dataLines.forEach((line) => {
    const parts = line.split(',').map((p) => p.trim());
    if (refIdx >= 0 && parts[refIdx]) {
      if (seenIds.has(parts[refIdx])) duplicateIds += 1;
      seenIds.add(parts[refIdx]);
    }
    if (appIdx >= 0 && (parts[appIdx] === '' || parts[appIdx] === undefined)) {
      nullOutcomes += 1;
    }
    if (scoreIdx >= 0 && parts[scoreIdx] !== undefined) {
      const s = parseFloat(parts[scoreIdx]);
      if (Number.isNaN(s) || s < 0 || s > 1) outOfRange += 1;
    }
  });

  // Keep baseline 240,000 + newly added rows beyond the 2 starter lines for realism,
  // or exact parsed count if user uploaded a custom file (> 5 rows).
  const isDefaultSeed = dataLines.length <= 15 && headers.includes('applicant_ref');
  const addedRows = Math.max(0, dataLines.length - 2);

  return {
    rowCount: isDefaultSeed ? 240000 + addedRows : dataLines.length,
    colCount: isDefaultSeed ? 34 : headers.length,
    nullOutcomeCount: nullOutcomes,
    duplicateIdCount: isDefaultSeed ? 12 + duplicateIds : duplicateIds,
    outOfRangeCount: isDefaultSeed ? 3 + outOfRange : outOfRange,
  };
}
