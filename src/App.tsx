import { useState } from 'react';
import type { NavSection, Problem } from './types/lifepilot';
import { useLifepilot } from './hooks/useLifepilot';
import { AppShell } from './components/AppShell';
import { ToastBanner } from './components/ToastBanner';
import { ProblemModal } from './features/problems/ProblemModal';
import { DashboardPage } from './pages/DashboardPage';
import { ProblemSolverPage } from './pages/ProblemSolverPage';
import { SolutionExplorerPage } from './pages/SolutionExplorerPage';
import { DecisionLabPage } from './pages/DecisionLabPage';
import { ActionPlannerPage } from './pages/ActionPlannerPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const lp = useLifepilot();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(
    () => lp.state.problems[0]?.id ?? null
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(
    () => lp.state.actionPlans[0]?.id ?? null
  );
  const [problemModalOpen, setProblemModalOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState<Problem | null>(null);

  const handleNavigate = (
    section: NavSection,
    problemId?: string,
    planId?: string
  ) => {
    setActiveSection(section);
    if (problemId !== undefined) setSelectedProblemId(problemId);
    if (planId !== undefined) setSelectedPlanId(planId);
  };

  const handleOpenNewProblem = () => {
    setEditingProblem(null);
    setProblemModalOpen(true);
  };

  const handleEditProblem = (problem: Problem) => {
    setEditingProblem(problem);
    setProblemModalOpen(true);
  };

  const handleCreatePlanFromDecision = (problemId: string, solutionId: string) => {
    const existing = lp.state.actionPlans.find((ap) => ap.problemId === problemId);
    if (existing) {
      handleNavigate('planner', problemId, existing.id);
      lp.notify('Opened existing action plan for this decision.', 'info');
      return;
    }
    const prob = lp.state.problems.find((p) => p.id === problemId);
    const sol = lp.state.solutions.find((s) => s.id === solutionId);
    if (!prob) return;
    const targetDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const planId = lp.createActionPlan({
      problemId,
      solutionId,
      title: sol ? `Execute: ${sol.title}` : `Action plan: ${prob.title.slice(0, 40)}`,
      objective: prob.desiredOutcome,
      targetDate,
      initialMilestoneTitle: 'Phase 1: Kickoff & verification',
    });
    handleNavigate('planner', problemId, planId);
  };

  return (
    <AppShell
      activeSection={activeSection}
      onNavigate={(section) => handleNavigate(section)}
      onNewProblem={handleOpenNewProblem}
      user={lp.state.user}
      problemCount={lp.state.problems.filter((p) => p.status !== 'improve').length}
      activePlanCount={lp.state.actionPlans.filter((ap) => ap.status === 'active').length}
    >
      {activeSection === 'dashboard' && (
        <DashboardPage
          state={lp.state}
          onNavigate={handleNavigate}
          onNewProblem={handleOpenNewProblem}
        />
      )}

      {activeSection === 'problems' && (
        <ProblemSolverPage
          state={lp.state}
          selectedProblemId={selectedProblemId}
          onSelectProblem={setSelectedProblemId}
          onNewProblem={handleOpenNewProblem}
          onEditProblem={handleEditProblem}
          onDeleteProblem={lp.deleteProblem}
          onUpdateProblem={lp.updateProblem}
          onAddConstraint={lp.addConstraint}
          onDeleteConstraint={lp.deleteConstraint}
          onNavigate={handleNavigate}
          onNotify={lp.notify}
        />
      )}

      {activeSection === 'solutions' && (
        <SolutionExplorerPage
          state={lp.state}
          selectedProblemId={selectedProblemId}
          onSelectProblem={setSelectedProblemId}
          onAddSolution={lp.addSolution}
          onUpdateSolution={lp.updateSolution}
          onDeleteSolution={lp.deleteSolution}
          onNewProblem={handleOpenNewProblem}
          onNavigate={handleNavigate}
        />
      )}

      {activeSection === 'decisions' && (
        <DecisionLabPage
          state={lp.state}
          selectedProblemId={selectedProblemId}
          onSelectProblem={setSelectedProblemId}
          onAddCriterion={lp.addCriterion}
          onUpdateCriterion={lp.updateCriterion}
          onDeleteCriterion={lp.deleteCriterion}
          onSetScore={lp.setDecisionScore}
          onSelectFinalDecision={lp.selectFinalDecision}
          onCreatePlanFromDecision={handleCreatePlanFromDecision}
          onNavigate={handleNavigate}
          onNewProblem={handleOpenNewProblem}
        />
      )}

      {activeSection === 'planner' && (
        <ActionPlannerPage
          state={lp.state}
          selectedPlanId={selectedPlanId}
          onSelectPlan={setSelectedPlanId}
          onCreatePlan={lp.createActionPlan}
          onUpdatePlanStatus={lp.updateActionPlanStatus}
          onDeletePlan={lp.deleteActionPlan}
          onAddMilestone={lp.addMilestone}
          onDeleteMilestone={lp.deleteMilestone}
          onAddTask={lp.addTask}
          onToggleTask={lp.toggleTask}
          onDeleteTask={lp.deleteTask}
          onNewProblem={handleOpenNewProblem}
        />
      )}

      {activeSection === 'history' && (
        <HistoryPage
          state={lp.state}
          onSaveOutcome={lp.saveOutcome}
          onNavigate={handleNavigate}
          onNewProblem={handleOpenNewProblem}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsPage
          state={lp.state}
          onUpdateProfile={lp.updateProfile}
          onUpdatePreferences={lp.updatePreferences}
          onExportBackup={lp.exportBackup}
          onImportBackup={lp.importBackup}
          onLoadSampleData={lp.loadSampleData}
          onClearAllData={lp.clearAllData}
        />
      )}

      <ProblemModal
        open={problemModalOpen}
        editingProblem={editingProblem}
        onClose={() => {
          setProblemModalOpen(false);
          setEditingProblem(null);
        }}
        onCreate={(payload) => {
          const id = lp.addProblem(payload);
          setSelectedProblemId(id);
          setActiveSection('problems');
        }}
        onUpdate={lp.updateProblem}
      />

      <ToastBanner toast={lp.toast} onDismiss={lp.dismissToast} />
    </AppShell>
  );
}
