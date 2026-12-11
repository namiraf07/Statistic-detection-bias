export type ScreenRoute =
  | 'login'
  | 'overview'
  | 'add-data'
  | 'pick-sample'
  | 'check-bias'
  | 'make-graph'
  | 'privacy-rules';

export type UserRole = 'Student' | 'Analyst' | 'Reviewer';

export interface UserPersona {
  role: UserRole;
  name: string;
  title: string;
  initials: string;
  email: string;
}

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Pass';

export type FindingStatus =
  | 'New'
  | 'Triaged'
  | 'Remediating'
  | 'Pending sign-off'
  | 'Verified'
  | 'Waived';

export interface FindingItem {
  id: string;
  projectId: string;
  projectShort: string;
  title: string;
  metricLabel: string;
  boundLabel: string;
  severity: Severity;
  status: FindingStatus;
  statusDetail: string;
  metricCode: string;
  remediationPlan?: string;
}

export interface ProjectSummary {
  id: string;
  sector: string;
  riskTier: string;
  badgeText: string;
  badgeSeverity: Severity;
  title: string;
  modelVersion: string;
  statsSummary: string;
  datasetId: string;
  datasetRows: number;
  runId: string;
  suppressedCells: number;
  diValue: string;
  eodValue: string;
}

export type ColumnRole =
  | 'Exclude (Identifier)'
  | 'Protected Attribute (A)'
  | 'Outcome Label (Y)'
  | 'Model Score (s)'
  | 'Prediction (Ŷ)'
  | 'Feature'
  | 'Exclude';

export interface DatasetColumn {
  name: string;
  typeAndNulls: string;
  sampleValues: string;
  piiStatus: 'PII Masked' | 'Sensitive Attr' | 'None';
  role: ColumnRole;
  options: ColumnRole[];
}

export type SamplingStrategyId =
  | 'stratified_min_per_group'
  | 'stratified_proportional'
  | 'stratified_equal'
  | 'outcome_balanced'
  | 'srs'
  | 'temporal_window'
  | 'cluster'
  | 'active_learning';

export interface SamplingConfig {
  strategy: SamplingStrategyId;
  targetN: number;
  selectedAttributes: string[];
  kFloor: number;
  emitWeights: boolean;
  alpha: '0.01' | '0.05' | '0.10';
  power: '0.80' | '0.85' | '0.90';
  baseRate: number;
  seed: string;
}

export interface StratumRow {
  key: string;
  sampledN: number;
  sharePct: number;
  achievedPower: number;
  suppressed: boolean;
}

export interface GraphReportItem {
  id: string;
  title: string;
  chartType: 'bar' | 'hist' | 'range';
  xAxis: 'ethnicity' | 'gender' | 'income';
  yAxis: 'approval' | 'sample';
  showTarget: boolean;
  summary: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  targetRoute: ScreenRoute;
  severity: Severity;
}
