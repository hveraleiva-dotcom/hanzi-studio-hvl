import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  Gamepad2,
  Layers,
  PenTool,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { BUILTIN_CHARACTERS } from './data/characters';
import type { AppTab, HanziEntry, UserStats } from './types';
import { extractCjkSequence } from './utils/hanziData';
import {
  loadUserStats,
  recordPractice,
  recordQuizResult,
  removeCustomChar,
  resetAllStats,
  saveUserStats,
  toggleFavorite,
  toggleMastered,
  upsertCustomChar,
} from './utils/storage';
import { AndroidInstallModal } from './components/AndroidInstallModal';
import { CharacterExplorer } from './components/CharacterExplorer';
import { FlashcardsView } from './components/FlashcardsView';
import { GamesView } from './components/GamesView';
import { StrokeRulesView } from './components/StrokeRulesView';
import { WritingStudio } from './components/WritingStudio';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof PenTool }[] = [
  { id: 'learn', label: 'Aprender', Icon: BookOpen },
  { id: 'write', label: 'Escribir', Icon: PenTool },
  { id: 'flashcards', label: 'Tarjetas', Icon: Layers },
  { id: 'games', label: 'Juegos', Icon: Gamepad2 },
  { id: 'rules', label: 'Reglas', Icon: Compass },
];

export function App() {
  const [stats, setStats] = useState<UserStats>(() => loadUserStats());
  const [activeTab, setActiveTab] = useState<AppTab>('write');
  const [selectedChar, setSelectedChar] = useState<string>('你');
  const [wordSequence, setWordSequence] = useState<string[]>(['你', '好']);

  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [speechNotice, setSpeechNotice] = useState(false);

  // Sync stats to localStorage
  useEffect(() => {
    saveUserStats(stats);
  }, [stats]);

  // Support URL hash like #你好 just like hanzi.guide
  useEffect(() => {
    const applyHash = () => {
      const raw = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      const seq = extractCjkSequence(raw);
      if (seq.length > 0) {
        setWordSequence(seq);
        setSelectedChar(seq[0]);
        setActiveTab('write');
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  // Capture Android Chrome / Samsung Internet PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const allCharacters = useMemo<HanziEntry[]>(() => {
    const customMap = new Map(stats.customChars.map((c) => [c.char, c]));
    const mergedBuiltin = BUILTIN_CHARACTERS.filter((c) => !customMap.has(c.char));
    return [...stats.customChars, ...mergedBuiltin];
  }, [stats.customChars]);

  const charMap = useMemo(() => {
    return new Map(allCharacters.map((c) => [c.char, c]));
  }, [allCharacters]);

  const currentEntry = charMap.get(selectedChar) ?? null;

  const masteredCount = useMemo(() => {
    return allCharacters.filter((c) => stats.progressByChar[c.char]?.mastered).length;
  }, [allCharacters, stats.progressByChar]);

  const handleSelectForWriting = useCallback((char: string, word?: string) => {
    const seq = word ? extractCjkSequence(word) : [char];
    setWordSequence(seq.length > 0 ? seq : [char]);
    setSelectedChar(char);
    setActiveTab('write');
  }, []);

  const handleSelectWord = useCallback((word: string) => {
    const seq = extractCjkSequence(word);
    if (seq.length === 0) return;
    setWordSequence(seq);
    setSelectedChar(seq[0]);
    setActiveTab('write');
  }, []);

  const handlePracticeComplete = useCallback((char: string, strokesCount: number) => {
    setStats((prev) => recordPractice(prev, char, strokesCount));
  }, []);

  const handleToggleMastered = useCallback((char: string) => {
    setStats((prev) => toggleMastered(prev, char));
  }, []);

  const handleToggleFavorite = useCallback((char: string) => {
    setStats((prev) => toggleFavorite(prev, char));
  }, []);

  const handleQuizResult = useCallback((char: string, isCorrect: boolean) => {
    setStats((prev) => recordQuizResult(prev, char, isCorrect));
  }, []);

  const handleAddCustomChar = useCallback((entry: HanziEntry) => {
    setStats((prev) => upsertCustomChar(prev, entry));
  }, []);

  const handleRemoveCustomChar = useCallback((char: string) => {
    setStats((prev) => removeCustomChar(prev, char));
  }, []);

  const handleTriggerInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setInstallModalOpen(false);
    }
  };

  const handleResetProgress = () => {
    if (
      window.confirm(
        '¿Seguro que quieres reiniciar tu racha, caracteres dominados y lista personalizada?',
      )
    ) {
      setStats(resetAllStats());
    }
  };

  const currentProgress = stats.progressByChar[selectedChar];

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <div className="brand-block">
            <div className="brand-seal" aria-hidden="true">
              汉
            </div>
            <div>
              <h1 className="brand-title">Hanzi Studio</h1>
              <span className="brand-subtitle">Chino Simplificado · 简体字</span>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Secciones principales">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`desktop-nav-btn ${activeTab === id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="header-stats">
            <span className="stat-chip" title="Días de racha">
              <Flame size={15} className="stat-flame" />
              <strong>{stats.streakDays}</strong>
            </span>
            <span className="stat-chip" title="Caracteres dominados">
              <CheckCircle2 size={15} className="stat-check" />
              <strong>{masteredCount}</strong>
              <span className="stat-total">/{allCharacters.length}</span>
            </span>

            {deferredPrompt ? (
              <button
                type="button"
                className="btn-install-pill"
                onClick={handleTriggerInstall}
              >
                <Download size={15} />
                <span>Instalar App</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-soft btn-xs"
                onClick={() => setInstallModalOpen(true)}
                title="Cómo usar como App en Android y Tablet"
              >
                <Smartphone size={15} />
                <span className="hide-xs">Android</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {speechNotice && (
        <div className="toast-banner">
          <span>
            Si no escuchas el audio en chino, activa el paquete de voz{' '}
            <strong>Chino (China)</strong> en Ajustes de Texto a voz de tu Android.
          </span>
          <div className="toast-actions">
            <button
              type="button"
              className="btn-soft btn-xs"
              onClick={() => {
                setSpeechNotice(false);
                setInstallModalOpen(true);
              }}
            >
              Ver cómo
            </button>
            <button
              type="button"
              className="btn-soft btn-xs"
              onClick={() => setSpeechNotice(false)}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <main className="main-content">
        {activeTab === 'learn' && (
          <CharacterExplorer
            characters={allCharacters}
            selectedChar={selectedChar}
            stats={stats}
            onSelectForWriting={handleSelectForWriting}
            onAddCustomChar={handleAddCustomChar}
            onRemoveCustomChar={handleRemoveCustomChar}
          />
        )}

        {activeTab === 'write' && (
          <WritingStudio
            char={selectedChar}
            entry={currentEntry}
            wordSequence={wordSequence}
            isMastered={Boolean(currentProgress?.mastered)}
            isFavorite={Boolean(currentProgress?.favorite)}
            practicedCount={currentProgress?.practicedCount ?? 0}
            onSelectChar={(c) => setSelectedChar(c)}
            onSelectWord={handleSelectWord}
            onToggleMastered={handleToggleMastered}
            onToggleFavorite={handleToggleFavorite}
            onPracticeComplete={handlePracticeComplete}
            onSpeechWarning={() => setSpeechNotice(true)}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            characters={allCharacters}
            stats={stats}
            onToggleMastered={handleToggleMastered}
            onOpenInWriter={(c) => handleSelectForWriting(c)}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            characters={allCharacters}
            onQuizResult={handleQuizResult}
            onOpenInWriter={(c) => handleSelectForWriting(c)}
          />
        )}

        {activeTab === 'rules' && (
          <StrokeRulesView onOpenInWriter={(c) => handleSelectForWriting(c)} />
        )}
      </main>

      <footer className="app-footer">
        <span>
          Trazos dibujados: <strong>{stats.totalStrokesDrawn}</strong> · Preguntas
          respondidas: <strong>{stats.totalQuizzesCompleted}</strong>
        </span>
        <div className="footer-links">
          <button
            type="button"
            className="link-btn"
            onClick={() => setInstallModalOpen(true)}
          >
            Guía para Android / Tablet
          </button>
          <button type="button" className="link-btn" onClick={handleResetProgress}>
            <RotateCcw size={13} />
            <span>Reiniciar progreso</span>
          </button>
        </div>
      </footer>

      {/* Mobile / Android Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-btn ${activeTab === id ? 'is-active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <AndroidInstallModal
        open={installModalOpen}
        canPromptInstall={Boolean(deferredPrompt)}
        onTriggerInstall={handleTriggerInstall}
        onClose={() => setInstallModalOpen(false)}
      />
    </div>
  );
}

export default App;
