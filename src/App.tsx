import { useEffect, useRef, useState } from 'react';
import { analyzePaymentInput } from './engine/analyzePayment';
import { evaluateDeterministicRules } from './engine/rulesEngine';
import { buildSafetyAssessment } from './engine/verdictMerger';
import { HomePage } from './pages/HomePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { SettingsPage } from './pages/SettingsPage';
import { SharedContentPage } from './pages/SharedContentPage';
import { VerdictPage } from './pages/VerdictPage';
import { analyzeContextWithAi } from './services/aiContextAnalyzer';
import {
  loadPreferences,
  resetPreferences,
  savePreferences,
} from './services/preferences';
import {
  consumeIncomingShare,
  type IncomingShareContent,
} from './services/shareTarget';
import type { TranslationKey } from './translations';
import type {
  AnalysisSessionInput,
  RegionalLanguage,
  SafetyAssessment,
  UserPreferences,
} from './types/safety';

type ScreenView = 'home' | 'shared' | 'verdict' | 'settings';

export function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [view, setView] = useState<ScreenView>('home');
  const [previousView, setPreviousView] = useState<ScreenView>('home');
  const [pendingShare, setPendingShare] = useState<IncomingShareContent | null>(null);
  const [assessment, setAssessment] = useState<SafetyAssessment<TranslationKey> | null>(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiTacticKeys, setAiTacticKeys] = useState<TranslationKey[]>([]);
  const analysisRunIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    void consumeIncomingShare(
      window.location.search,
      window.location.pathname,
    ).then((share) => {
      if (!active || !share) return;
      setPendingShare(share);
      setView('shared');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view, preferences.onboardingComplete]);

  const handleCompleteOnboarding = (language: RegionalLanguage) => {
    const updated = savePreferences({
      ...preferences,
      preferredLanguage: language,
      onboardingComplete: true,
    });
    setPreferences(updated);
    setView(pendingShare ? 'shared' : 'home');
  };

  if (!preferences.onboardingComplete || !preferences.preferredLanguage) {
    return (
      <OnboardingPage
        initialLanguage={preferences.preferredLanguage}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  const secondaryLang = preferences.preferredLanguage;

  const openSettingsFrom = (from: ScreenView) => {
    setPreviousView(from);
    setView('settings');
  };

  const handleAnalyze = (input: AnalysisSessionInput) => {
    const runId = ++analysisRunIdRef.current;
    const deterministic = analyzePaymentInput(input.rawPayload, input.contextMessage);
    setAssessment(deterministic);
    setAiTacticKeys([]);
    setPendingShare(null);
    setView('verdict');

    if (input.contextMessage.trim().length > 0) {
      setAiChecking(true);
      void analyzeContextWithAi(input.contextMessage, deterministic.parsed).then(
        (aiResult) => {
          if (analysisRunIdRef.current !== runId) return;
          setAiChecking(false);
          if (aiResult.status === 'ok') {
            setAiTacticKeys(aiResult.tacticKeys);
            const deterministicFindings = evaluateDeterministicRules(
              deterministic.parsed,
              input.contextMessage,
            );
            setAssessment(
              buildSafetyAssessment(
                deterministic.parsed,
                deterministicFindings,
                input.contextMessage,
                aiResult.verdictFloor,
              ),
            );
          }
        },
      );
    } else {
      setAiChecking(false);
    }
  };

  const handleSaveSettings = (updated: UserPreferences) => {
    const saved = savePreferences(updated);
    setPreferences(saved);
  };

  const handleResetSetup = () => {
    analysisRunIdRef.current += 1;
    const cleared = resetPreferences();
    setPreferences(cleared);
    setAssessment(null);
    setPendingShare(null);
    setAiTacticKeys([]);
    setAiChecking(false);
    setView('home');
  };

  if (view === 'settings') {
    return (
      <SettingsPage
        preferences={preferences}
        secondaryLang={secondaryLang}
        onSave={handleSaveSettings}
        onReset={handleResetSetup}
        onBack={() => setView(previousView)}
      />
    );
  }

  if (view === 'shared' && pendingShare) {
    return (
      <SharedContentPage
        shared={pendingShare}
        secondaryLang={secondaryLang}
        onAnalyze={handleAnalyze}
        onCancel={() => {
          setPendingShare(null);
          setView('home');
        }}
        onOpenSettings={() => openSettingsFrom('shared')}
      />
    );
  }

  if (view === 'verdict' && assessment) {
    return (
      <VerdictPage
        assessment={assessment}
        secondaryLang={secondaryLang}
        trustedContactName={preferences.trustedContactName}
        trustedContactPhone={preferences.trustedContactPhone}
        aiChecking={aiChecking}
        aiTacticKeys={aiTacticKeys}
        onCheckAnother={() => {
          analysisRunIdRef.current += 1;
          setAssessment(null);
          setPendingShare(null);
          setAiTacticKeys([]);
          setAiChecking(false);
          setView('home');
        }}
        onOpenSettings={() => openSettingsFrom('verdict')}
      />
    );
  }

  return (
    <HomePage
      secondaryLang={secondaryLang}
      onAnalyze={handleAnalyze}
      onOpenSettings={() => openSettingsFrom('home')}
    />
  );
}

export default App;
