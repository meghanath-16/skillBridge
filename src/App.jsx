import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { EditorialLoading } from './components/ui/States';

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const DesignSystemPage = lazy(() => import('./pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const GitHubIntelligencePage = lazy(() => import('./pages/GitHubIntelligencePage').then((m) => ({ default: m.GitHubIntelligencePage })));
const SkillAnalysisPage = lazy(() => import('./pages/SkillAnalysisPage').then((m) => ({ default: m.SkillAnalysisPage })));
const LearningExperiencePage = lazy(() => import('./pages/LearningExperiencePage').then((m) => ({ default: m.LearningExperiencePage })));
const AssessmentsPage = lazy(() => import('./pages/AssessmentsPage').then((m) => ({ default: m.AssessmentsPage })));
const JobMatchingPage = lazy(() => import('./pages/JobMatchingPage').then((m) => ({ default: m.JobMatchingPage })));
const TutorPage = lazy(() => import('./pages/TutorPage').then((m) => ({ default: m.TutorPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

export default function App() {
  const navigate = useNavigate();
  const openDiscover = () => navigate('/onboarding');

  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<EditorialLoading label="Opening SkillBridge…" />}>
        <Routes>
          <Route path="/" element={<LandingPage onDiscover={openDiscover} />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/journey" element={<DashboardPage />} />
          <Route path="/github" element={<GitHubIntelligencePage />} />
          <Route path="/careers" element={<Navigate to="/dashboard" replace />} />
          <Route path="/skills" element={<SkillAnalysisPage />} />
          <Route path="/learn" element={<LearningExperiencePage />} />
          <Route path="/tutor" element={<TutorPage />} />
          <Route path="/assess" element={<AssessmentsPage />} />
          <Route path="/match" element={<JobMatchingPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/system" element={<DesignSystemPage onDiscover={openDiscover} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </MotionConfig>
  );
}
