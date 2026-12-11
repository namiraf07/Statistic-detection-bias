import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BiasDetectionView } from './components/BiasDetectionView';
import { DatasetUploadView } from './components/DatasetUploadView';
import { GovernanceDashboard } from './components/GovernanceDashboard';
import { GraphBuilderView } from './components/GraphBuilderView';
import { LoginView } from './components/LoginView';
import { PrivacyRulesView } from './components/PrivacyRulesView';
import { SamplingConfigView } from './components/SamplingConfigView';
import {
  DEFAULT_SAMPLING_CONFIG,
  INITIAL_COLUMNS,
  INITIAL_CSV_TEXT,
  INITIAL_FINDINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
} from './data/seedData';
import {
  DatasetColumn,
  FindingItem,
  GraphReportItem,
  NotificationItem,
  SamplingConfig,
  ScreenRoute,
  UserPersona,
} from './types';

const STORAGE_KEY = 'samaguard_workspace_v1';

interface PersistedState {
  user: UserPersona | null;
  route: ScreenRoute;
  activeProjectId: string;
  findings: FindingItem[];
  datasetName: string;
  linkedModel: string;
  csvText: string;
  columns: DatasetColumn[];
  datasetVersion: number;
  samplingConfig: SamplingConfig;
  achievedSampleN: number;
  suppressedCellsCount: number;
  aiBudgetSpentRM: number;
  reportItems: GraphReportItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    user: null,
    route: 'login',
    activeProjectId: INITIAL_PROJECTS[0].id,
    findings: INITIAL_FINDINGS,
    datasetName: 'ccris_scored_2026Q3',
    linkedModel: 'AltScore v2.3.1 (mdl_altscore)',
    csvText: INITIAL_CSV_TEXT,
    columns: INITIAL_COLUMNS,
    datasetVersion: 3,
    samplingConfig: DEFAULT_SAMPLING_CONFIG,
    achievedSampleN: 11864,
    suppressedCellsCount: 1,
    aiBudgetSpentRM: 143,
    reportItems: [],
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const activeProject =
    INITIAL_PROJECTS.find((p) => p.id === state.activeProjectId) ?? INITIAL_PROJECTS[0];

  const openFindingsBadgeCount = state.findings.filter(
    (f) => f.severity === 'Critical' || f.status === 'Pending sign-off'
  ).length;

  const handleLogin = (persona: UserPersona) => {
    setState((prev) => ({
      ...prev,
      user: persona,
      route: 'overview',
    }));
  };

  const handleSignOut = () => {
    setState((prev) => ({
      ...prev,
      user: null,
      route: 'login',
    }));
  };

  const handleNavigate = (route: ScreenRoute) => {
    setState((prev) => ({ ...prev, route }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateFinding = (id: string, patch: Partial<FindingItem>) => {
    setState((prev) => ({
      ...prev,
      findings: prev.findings.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleAssignRemediation = (findingId: string, planTitle: string) => {
    setState((prev) => ({
      ...prev,
      findings: prev.findings.map((f) =>
        f.id === findingId
          ? {
              ...f,
              status: 'Pending sign-off',
              statusDetail: 'Ready for Hafiz',
              remediationPlan: planTitle,
            }
          : f
      ),
    }));
  };

  if (!state.user || state.route === 'login') {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <AppShell
      activeRoute={state.route}
      onNavigate={handleNavigate}
      user={state.user}
      onSignOut={handleSignOut}
      openFindingsBadgeCount={openFindingsBadgeCount}
      projects={INITIAL_PROJECTS}
      activeProjectId={state.activeProjectId}
      onSelectProject={(projectId) => setState((prev) => ({ ...prev, activeProjectId: projectId }))}
      notifications={notifications}
      onMarkAllRead={() =>
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
      }
      onClickNotification={(item) => {
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
        );
        handleNavigate(item.targetRoute);
      }}
    >
      {state.route === 'overview' && (
        <GovernanceDashboard
          user={state.user}
          findings={state.findings}
          onUpdateFinding={handleUpdateFinding}
          projects={INITIAL_PROJECTS}
          activeProjectId={state.activeProjectId}
          onSelectProject={(projectId) =>
            setState((prev) => ({ ...prev, activeProjectId: projectId }))
          }
          onNavigate={handleNavigate}
          totalSampleRows={state.achievedSampleN}
          suppressedCellsCount={state.suppressedCellsCount}
          aiBudgetSpentRM={state.aiBudgetSpentRM}
        />
      )}

      {state.route === 'add-data' && (
        <DatasetUploadView
          activeProject={activeProject}
          datasetName={state.datasetName}
          onChangeDatasetName={(datasetName) => setState((prev) => ({ ...prev, datasetName }))}
          linkedModel={state.linkedModel}
          onChangeLinkedModel={(linkedModel) => setState((prev) => ({ ...prev, linkedModel }))}
          csvText={state.csvText}
          onChangeCsvText={(csvText) => setState((prev) => ({ ...prev, csvText }))}
          columns={state.columns}
          onChangeColumns={(columns) => setState((prev) => ({ ...prev, columns }))}
          datasetVersion={state.datasetVersion}
          onSaveDatasetVersion={() =>
            setState((prev) => ({ ...prev, datasetVersion: prev.datasetVersion + 1 }))
          }
          onNavigate={handleNavigate}
        />
      )}

      {state.route === 'pick-sample' && (
        <SamplingConfigView
          activeProject={activeProject}
          config={state.samplingConfig}
          onChangeConfig={(samplingConfig) => setState((prev) => ({ ...prev, samplingConfig }))}
          onSaveSamplePlan={(achievedSampleN, suppressedCellsCount) =>
            setState((prev) => ({ ...prev, achievedSampleN, suppressedCellsCount }))
          }
          onNavigate={handleNavigate}
        />
      )}

      {state.route === 'check-bias' && (
        <BiasDetectionView
          activeProject={activeProject}
          samplingConfig={state.samplingConfig}
          achievedSampleN={state.achievedSampleN}
          onAssignRemediation={handleAssignRemediation}
          onRecordAiSpend={(amountRM) =>
            setState((prev) => ({
              ...prev,
              aiBudgetSpentRM: Math.min(1500, prev.aiBudgetSpentRM + amountRM),
            }))
          }
          findings={state.findings}
          onNavigate={handleNavigate}
        />
      )}

      {state.route === 'make-graph' && (
        <GraphBuilderView
          activeProject={activeProject}
          achievedSampleN={state.achievedSampleN}
          reportItems={state.reportItems}
          onAddToReport={(item) =>
            setState((prev) => ({ ...prev, reportItems: [...prev.reportItems, item] }))
          }
        />
      )}

      {state.route === 'privacy-rules' && (
        <PrivacyRulesView kFloor={state.samplingConfig.kFloor} onNavigate={handleNavigate} />
      )}
    </AppShell>
  );
}
