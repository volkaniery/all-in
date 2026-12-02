import React, { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ComebackScreen } from './components/ComebackScreen';
import { EntryScreen } from './components/EntryScreen';
import { Header } from './components/Header';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PixelSceneBackground } from './components/PixelSceneBackground';
import { ProgressRail } from './components/ProgressRail';
import { QuestionScreen } from './components/QuestionScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { WagerScreen } from './components/WagerScreen';
import {
  decodeQuestionAnswer,
  getDailyQuestions,
  loadDailyQuestions,
} from './data/dailySelector';
import {
  canBailOut,
  createInitialRunState,
  gameReducer,
  reconcileHydratedRunState,
} from './engine/gameReducer';
import { trackGameEvent } from './engine/analytics';
import { computeRunMetrics } from './engine/shareFormatter';
import {
  getLocalDateKey,
  loadRunState,
  saveRunState,
} from './engine/storage';
import type { DailyRunState, RawTriviaQuestion } from './engine/types';
import { DEFAULT_THEME, getCategoryTheme } from './styles/categoryThemes';

function initializeTodayState(): DailyRunState {
  const todayKey = getLocalDateKey();
  const saved = loadRunState(todayKey);
  if (!saved) {
    return createInitialRunState(todayKey);
  }
  const questions = getDailyQuestions(saved.dateKey);
  const reconciled = reconcileHydratedRunState(
    saved,
    questions,
    decodeQuestionAnswer,
    Date.now(),
  );
  if (reconciled !== saved) {
    saveRunState(reconciled);
  }
  return reconciled;
}

export const App: React.FC = () => {
  const [runState, setRunState] = useState<DailyRunState>(initializeTodayState);
  const [questions, setQuestions] = useState<RawTriviaQuestion[]>(() =>
    getDailyQuestions(runState.dateKey),
  );
  const [questionsReady, setQuestionsReady] = useState<boolean>(
    () => runState.phase === 'IDLE' || runState.phase === 'SUMMARY',
  );
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [helpOpen, setHelpOpen] = useState<boolean>(false);

  // Load monthly static daily schedule (/daily/YYYY-MM.json) with instant fallback
  useEffect(() => {
    let cancelled = false;
    void loadDailyQuestions(runState.dateKey).then((loaded) => {
      if (cancelled) return;
      setQuestions(loaded);
      setRunState((prev) =>
        reconcileHydratedRunState(prev, loaded, decodeQuestionAnswer, Date.now()),
      );
      setQuestionsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [runState.dateKey]);

  useEffect(() => {
    if (runState.phase !== 'IDLE') {
      saveRunState(runState);
    }
  }, [runState]);

  useEffect(() => {
    soundEngine.setLadderRung(runState.currentIndex);
  }, [runState.currentIndex]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMuted();
    setMuted(nextMuted);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMute]);

  const handleStartRun = useCallback(() => {
    const freshDateKey = getLocalDateKey();
    soundEngine.unlockAndStartAmbient();
    soundEngine.playStartRun();
    trackGameEvent('run_started', { dateKey: freshDateKey });

    setRunState((prev) => {
      const base =
        prev.dateKey === freshDateKey ? prev : createInitialRunState(freshDateKey);
      const existing = loadRunState(freshDateKey);
      if (existing && existing.phase !== 'IDLE') {
        return reconcileHydratedRunState(
          existing,
          getDailyQuestions(freshDateKey),
          decodeQuestionAnswer,
          Date.now(),
        );
      }
      return gameReducer(base, { type: 'START_RUN' });
    });
  }, []);

  const handleLockWager = useCallback((wager: number) => {
    soundEngine.unlockAndStartAmbient();
    setRunState((prev) => {
      soundEngine.playLockWager(wager > 0 && wager === prev.balance);
      return gameReducer(prev, {
        type: 'LOCK_WAGER',
        wager,
        nowMs: Date.now(),
      });
    });
  }, []);

  const handleEnterComeback = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.playLockWager(false);
    setRunState((prev) =>
      gameReducer(prev, {
        type: 'ENTER_COMEBACK',
        nowMs: Date.now(),
      }),
    );
  }, []);

  const handleSubmitAnswer = useCallback(
    (selectedOption: number, autoLocked = false) => {
      soundEngine.unlockAndStartAmbient();
      setRunState((prev) => {
        if (prev.phase !== 'QUESTION') return prev;
        const activeQuestion = questions[prev.currentIndex];
        if (!activeQuestion) return prev;

        const correctOption = decodeQuestionAnswer(activeQuestion);
        const next = gameReducer(prev, {
          type: 'SUBMIT_ANSWER',
          selectedOption,
          correctOption,
          question: activeQuestion,
          nowMs: Date.now(),
          autoLocked,
        });

        const latest = next.rounds[next.rounds.length - 1];
        if (latest) {
          if (latest.outcome === 'CORRECT_WAGER') {
            soundEngine.playCorrectWager();
          } else if (
            latest.outcome === 'CORRECT_ZERO' ||
            latest.outcome === 'CORRECT_COMEBACK'
          ) {
            soundEngine.playCorrectNeutral();
          } else {
            soundEngine.playWrong();
          }
        }

        return next;
      });
    },
    [questions],
  );

  const handleExpireTimer = useCallback(() => {
    setRunState((prev) => {
      if (prev.phase !== 'QUESTION') return prev;
      const activeQuestion = questions[prev.currentIndex];
      if (!activeQuestion) return prev;

      const correctOption = decodeQuestionAnswer(activeQuestion);
      soundEngine.playWrong();
      return gameReducer(prev, {
        type: 'EXPIRE_TIMER',
        correctOption,
        question: activeQuestion,
        nowMs: Date.now(),
      });
    });
  }, [questions]);

  const handleAdvanceNext = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.playChipTap();
    setRunState((prev) => {
      const next = gameReducer(prev, { type: 'ADVANCE_NEXT' });
      if (prev.phase !== 'SUMMARY' && next.phase === 'SUMMARY') {
        const m = computeRunMetrics(next);
        trackGameEvent('run_completed', {
          endReason: next.endReason ?? 'COMPLETED',
          finalScore: m.finalScore,
          peakBalance: m.peakBalance,
          answered: m.answeredCount,
          correct: m.correctCount,
        });
      }
      return next;
    });
  }, []);

  const handleBailOut = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.playBailOut();
    setRunState((prev) => {
      const remaining = questions.slice(prev.rounds.length);
      const next = gameReducer(prev, {
        type: 'BAIL_OUT',
        remainingQuestions: remaining,
        decodeAnswer: decodeQuestionAnswer,
        nowMs: Date.now(),
      });
      if (next.phase === 'SUMMARY') {
        const m = computeRunMetrics(next);
        trackGameEvent('run_completed', {
          endReason: 'BAILED_OUT',
          finalScore: m.finalScore,
          peakBalance: m.peakBalance,
          answered: m.answeredCount,
          correct: m.correctCount,
        });
      }
      return next;
    });
  }, [questions]);

  const handleStartNewDayRun = useCallback((freshDateKey: string) => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.playStartRun();
    const saved = loadRunState(freshDateKey);
    if (saved) {
      setRunState(saved);
      return;
    }
    const fresh = createInitialRunState(freshDateKey);
    setRunState(gameReducer(fresh, { type: 'START_RUN' }));
  }, []);

  const activeQuestion = questions[runState.currentIndex] ?? questions[0];
  const latestRound =
    runState.rounds.length > 0
      ? runState.rounds[runState.rounds.length - 1]
      : null;
  const allowBail = canBailOut(runState);

  const isCategoryPhase =
    runState.phase === 'WAGER' ||
    runState.phase === 'COMEBACK_READY' ||
    runState.phase === 'QUESTION' ||
    runState.phase === 'REVEAL';

  const activeTheme = isCategoryPhase
    ? getCategoryTheme(activeQuestion?.category)
    : DEFAULT_THEME;

  const themeVars = {
    '--bg-canvas': activeTheme.skyTop,
    '--bg-panel': activeTheme.panelBg,
    '--bg-elevated': activeTheme.elevated,
    '--bg-elevated-hover': activeTheme.elevatedHover,
    '--border-pixel': activeTheme.borderPixel,
    '--border-strong': activeTheme.borderStrong,
    '--cat-accent': activeTheme.accent,
    '--cat-accent-shadow': activeTheme.accentShadow,
    '--cat-accent-ink': activeTheme.accentInk,
    '--cat-accent-tint': activeTheme.accentTint,
  } as React.CSSProperties;

  return (
    <div className="relative flex min-h-dvh flex-col" style={themeVars}>
      <PixelSceneBackground theme={activeTheme} />

      <div className="relative z-10 flex min-h-dvh flex-col">
        <Header
          editionNumber={runState.editionNumber}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenHelp={() => {
            soundEngine.playChipTap();
            setHelpOpen(true);
          }}
        />

        <ProgressRail
          rounds={runState.rounds}
          currentIndex={runState.currentIndex}
          phase={runState.phase}
          balance={runState.balance}
        />

        {runState.phase === 'IDLE' && (
          <EntryScreen
            dateKey={runState.dateKey}
            editionNumber={runState.editionNumber}
            onStartRun={handleStartRun}
          />
        )}

        {questionsReady && runState.phase === 'WAGER' && activeQuestion && (
          <WagerScreen
            questionIndex={runState.currentIndex}
            question={activeQuestion}
            balance={runState.balance}
            allowBailOut={allowBail}
            onLockWager={handleLockWager}
            onBailOut={handleBailOut}
          />
        )}

        {questionsReady && runState.phase === 'COMEBACK_READY' && activeQuestion && (
          <ComebackScreen
            questionIndex={runState.currentIndex}
            question={activeQuestion}
            onEnterComeback={handleEnterComeback}
          />
        )}

        {questionsReady &&
          (runState.phase === 'QUESTION' || runState.phase === 'REVEAL') &&
          activeQuestion && (
            <QuestionScreen
              phase={runState.phase}
              questionIndex={runState.currentIndex}
              question={activeQuestion}
              balance={runState.balance}
              lockedWager={runState.lockedWager}
              isComebackActive={runState.isComebackActive}
              questionDeadlineAt={runState.questionDeadlineAt}
              latestRound={latestRound}
              allowBailOut={allowBail}
              onSubmitAnswer={handleSubmitAnswer}
              onExpireTimer={handleExpireTimer}
              onAdvanceNext={handleAdvanceNext}
              onBailOut={handleBailOut}
            />
          )}

        {runState.phase === 'SUMMARY' && (
          <SummaryScreen
            runState={runState}
            onStartNewDayRun={handleStartNewDayRun}
          />
        )}
      </div>

      <HowToPlayModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};

export default App;
