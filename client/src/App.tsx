import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { OnboardingModal } from './components/OnboardingModal';

import { Dashboard } from './pages/Dashboard';
import { MyLearning } from './pages/MyLearning';
import { UploadMaterial } from './pages/UploadMaterial';
import { LearningWorkspace } from './pages/LearningWorkspace';
import { ProgressAnalytics } from './pages/ProgressAnalytics';
import { ProfileSettings } from './pages/ProfileSettings';
import { LoginPage } from './pages/LoginPage';

const MainApp: React.FC = () => {
  const { user, isLoading } = useAuth();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);

  // Deep link states
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  // Show spinner only while loading initial auth token verification
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Starting C3 Tutor...</p>
        </div>
      </div>
    );
  }

  // If not logged in, show the functional Login & Signup page
  if (!user) {
    return <LoginPage />;
  }

  // When logged in, display the full learning workspace
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar
        onOpenAuth={() => {}}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTopicId(null);
          setActiveTab(tab);
        }}
      />

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTopicId ? 'workspace' : activeTab}
          setActiveTab={(tab) => {
            setActiveTopicId(null);
            setActiveTab(tab);
          }}
        />

        {/* Content Area */}
        <main className="flex-1 overflow-x-hidden">
          {activeTopicId ? (
            <LearningWorkspace
              topicId={activeTopicId}
              onBackToRoadmap={() => {
                setActiveTopicId(null);
                setActiveTab('roadmaps');
              }}
              onNextTopic={(nextId) => {
                setActiveTopicId(nextId);
              }}
            />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <Dashboard
                  onOpenNewRoadmap={() => setOnboardingModalOpen(true)}
                  onNavigateToRoadmap={(rId) => {
                    setSelectedRoadmapId(rId);
                    setActiveTab('roadmaps');
                  }}
                  onNavigateToTopic={(tId) => {
                    setActiveTopicId(tId);
                  }}
                  onNavigateToUpload={() => {
                    setActiveTab('upload');
                  }}
                />
              )}

              {activeTab === 'roadmaps' && (
                <MyLearning
                  onOpenNewRoadmap={() => setOnboardingModalOpen(true)}
                  onNavigateToTopic={(tId) => {
                    setActiveTopicId(tId);
                  }}
                  selectedRoadmapId={selectedRoadmapId}
                />
              )}

              {activeTab === 'upload' && (
                <UploadMaterial
                  onRoadmapGenerated={(roadmapId) => {
                    setSelectedRoadmapId(roadmapId);
                    setActiveTab('roadmaps');
                  }}
                />
              )}

              {activeTab === 'analytics' && <ProgressAnalytics />}

              {activeTab === 'settings' && <ProfileSettings />}
            </>
          )}
        </main>
      </div>

      {/* Onboarding / New Roadmap Wizard */}
      <OnboardingModal
        isOpen={onboardingModalOpen}
        onClose={() => setOnboardingModalOpen(false)}
        onSuccess={(roadmapId) => {
          setSelectedRoadmapId(roadmapId);
          setActiveTab('roadmaps');
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
