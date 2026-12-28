import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  PenTool,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { HanziEntry, HanziLevel, ToneNumber, UserStats } from '../types';
import { TONE_META, entryMatchesLevel, extractCjkSequence } from '../utils/hanziData';
import { speakMandarin } from '../utils/speech';

type FilterTab = 'Todos' | HanziLevel | 'Favoritos' | 'Por repasar';

interface CharacterExplorerProps {
  characters: HanziEntry[];
  selectedChar: string;
  stats: UserStats;
  onSelectForWriting: (char: string, word?: string) => void;
  onAddCustomChar: (entry: HanziEntry) => void;
  onRemoveCustomChar: (char: string) => void;
}

const FILTER_TABS: FilterTab[] = [
  'Todos',
  'Radicales',
  'HSK 1',
  'HSK 2',
  'HSK 3',
  'Por repasar',
  'Favoritos',
  'Personalizado',
];

export function CharacterExplorer({
  characters,
  selectedChar,
  stats,
  onSelectForWriting,
  onAddCustomChar,
  onRemoveCustomChar,
}: CharacterExplorerProps) {
  const [filter, setFilter] = useState<FilterTab>('HSK 1');
  const [cumulativePdf, setCumulativePdf] = useState(true);
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newChar, setNewChar] = useState('');
  const [newPinyin, setNewPinyin] = useState('');
  const [newTone, setNewTone] = useState<ToneNumber>(1);
  const [newMeaning, setNewMeaning] = useState('');

  const cjkInQuery = useMemo(() => extractCjkSequence(query), [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return characters.filter((item) => {
      const prog = stats.progressByChar[item.char];
      if (filter === 'Favoritos' && !prog?.favorite) return false;
      if (filter === 'Por repasar' && prog?.mastered) return false;
      if (
        filter !== 'Todos' &&
        filter !== 'Favoritos' &&
        filter !== 'Por repasar' &&
        !entryMatchesLevel(item, filter, cumulativePdf)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.char.includes(q) ||
        item.pinyin.toLowerCase().includes(q) ||
        item.pinyinAscii.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.examples.some(
          (ex) =>
            ex.hanzi.includes(q) ||
            ex.meaning.toLowerCase().includes(q) ||
            ex.pinyin.toLowerCase().includes(q),
        )
      );
    });
  }, [characters, filter, cumulativePdf, query, stats.progressByChar]);

  const tabCounts = useMemo(() => {
    const counts: Partial<Record<FilterTab, number>> = {
      Todos: characters.length,
      Radicales: 0,
      'HSK 1': 0,
      'HSK 2': 0,
      'HSK 3': 0,
      Personalizado: 0,
      Favoritos: 0,
      'Por repasar': 0,
    };
    for (const c of characters) {
      const prog = stats.progressByChar[c.char];
      if (prog?.favorite) counts.Favoritos = (counts.Favoritos ?? 0) + 1;
      if (!prog?.mastered) counts['Por repasar'] = (counts['Por repasar'] ?? 0) + 1;
      if (entryMatchesLevel(c, 'Radicales', true)) counts.Radicales = (counts.Radicales ?? 0) + 1;
      if (entryMatchesLevel(c, 'HSK 1', cumulativePdf)) counts['HSK 1'] = (counts['HSK 1'] ?? 0) + 1;
      if (entryMatchesLevel(c, 'HSK 2', cumulativePdf)) counts['HSK 2'] = (counts['HSK 2'] ?? 0) + 1;
      if (entryMatchesLevel(c, 'HSK 3', cumulativePdf)) counts['HSK 3'] = (counts['HSK 3'] ?? 0) + 1;
      if (c.level === 'Personalizado') counts.Personalizado = (counts.Personalizado ?? 0) + 1;
    }
    return counts;
  }, [characters, stats.progressByChar, cumulativePdf]);

  const masteredCount = useMemo(() => {
    return characters.filter((c) => stats.progressByChar[c.char]?.mastered).length;
  }, [characters, stats.progressByChar]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cjk = extractCjkSequence(newChar);
    if (cjk.length === 0) return;

    const targetChar = cjk[0];
    const cleanPinyin = newPinyin.trim() || '—';
    const entry: HanziEntry = {
      char: targetChar,
      pinyin: cleanPinyin,
      pinyinAscii: cleanPinyin
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
      tone: newTone,
      meaning: newMeaning.trim() || 'Carácter personalizado',
      level: 'Personalizado',
      radical: 'Personalizado',
      strokes: 0,
      tip: 'Carácter añadido a tu lista personal de estudio.',
      examples: [],
    };
    onAddCustomChar(entry);
    setNewChar('');
    setNewPinyin('');
    setNewMeaning('');
    setShowAddForm(false);
    setFilter('Personalizado');
    onSelectForWriting(targetChar);
  };

  return (
    <div className="explorer-wrap">
      <div className="explorer-top-bar">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca carácter (你好), pinyin (nihao) o significado..."
            aria-label="Buscar caracteres"
          />
          {query && (
            <button
              type="button"
              className="btn-clear-search"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowAddForm((v) => !v)}
        >
          <Plus size={16} />
          <span>Añadir carácter</span>
        </button>
      </div>

      {cjkInQuery.length > 0 && (
        <div className="instant-practice-banner">
          <div>
            <strong>¿Quieres practicar "{cjkInQuery.join('')}" ahora?</strong>
            <span>
              Puedes abrir el estudio de trazos directamente para cualquier carácter chino
              simplificado.
            </span>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onSelectForWriting(cjkInQuery[0], cjkInQuery.join(''))}
          >
            <PenTool size={15} />
            <span>Practicar "{cjkInQuery.join('')}"</span>
          </button>
        </div>
      )}

      {showAddForm && (
        <form className="custom-char-form" onSubmit={handleQuickAddSubmit}>
          <div className="custom-form-header">
            <h3>Agregar carácter a "Mi Lista"</h3>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setShowAddForm(false)}
              aria-label="Cerrar formulario"
            >
              <X size={16} />
            </button>
          </div>
          <div className="custom-form-grid">
            <label>
              <span>Carácter chino *</span>
              <input
                type="text"
                value={newChar}
                onChange={(e) => setNewChar(e.target.value)}
                placeholder="Ej: 龙"
                maxLength={4}
                required
              />
            </label>
            <label>
              <span>Pinyin</span>
              <input
                type="text"
                value={newPinyin}
                onChange={(e) => setNewPinyin(e.target.value)}
                placeholder="Ej: lóng"
              />
            </label>
            <label>
              <span>Tono</span>
              <select
                value={newTone}
                onChange={(e) => setNewTone(Number(e.target.value) as ToneNumber)}
              >
                <option value={1}>1.º tono (ˉ)</option>
                <option value={2}>2.º tono (ˊ)</option>
                <option value={3}>3.º tono (ˇ)</option>
                <option value={4}>4.º tono (ˋ)</option>
                <option value={5}>Tono neutro</option>
              </select>
            </label>
            <label>
              <span>Significado en español</span>
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Ej: dragón"
              />
            </label>
          </div>
          <div className="custom-form-actions">
            <button type="submit" className="btn-primary">
              Guardar y practicar trazos
            </button>
          </div>
        </form>
      )}

      <div className="filter-pills-scroll" role="tablist" aria-label="Niveles">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            className={`filter-pill ${filter === tab ? 'is-active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab === 'Personalizado' ? 'Mi Lista' : tab}
            {typeof tabCounts[tab] === 'number' ? ` (${tabCounts[tab]})` : ''}
          </button>
        ))}
      </div>

      <div className="explorer-summary-row">
        <span>
          Mostrando <strong>{filtered.length}</strong> caracteres
          {(filter === 'HSK 2' || filter === 'HSK 3') && (
            <>
              {' · '}
              <button
                type="button"
                className="btn-soft"
                style={{ padding: '3px 10px', fontSize: '0.78rem', marginLeft: 4 }}
                onClick={() => setCumulativePdf((v) => !v)}
              >
                {cumulativePdf ? 'Ver solo nuevos del nivel' : 'Ver lista completa PDF'}
              </button>
            </>
          )}
        </span>
        <span>
          Dominados en total: <strong>{masteredCount}</strong> / {characters.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No hay caracteres que coincidan con este filtro o búsqueda.</p>
          {filter !== 'Todos' && (
            <button
              type="button"
              className="btn-soft"
              onClick={() => {
                setFilter('Todos');
                setQuery('');
              }}
            >
              Ver todos los caracteres
            </button>
          )}
        </div>
      ) : (
        <div className="char-cards-grid">
          {filtered.map((item) => {
            const prog = stats.progressByChar[item.char];
            const toneInfo = TONE_META[item.tone];
            const isSelected = selectedChar === item.char;

            return (
              <div
                key={item.char}
                className={`char-grid-card ${isSelected ? 'is-selected' : ''} ${
                  prog?.mastered ? 'is-mastered' : ''
                }`}
              >
                <button
                  type="button"
                  className="char-card-main"
                  onClick={() => onSelectForWriting(item.char)}
                >
                  <div className="char-card-top">
                    <span className="char-card-level">
                      {filter === 'HSK 1' || filter === 'HSK 2' || filter === 'HSK 3'
                        ? filter
                        : item.level}
                    </span>
                    <div className="char-card-badges">
                      {prog?.favorite && (
                        <Heart size={14} className="badge-fav" fill="currentColor" />
                      )}
                      {prog?.mastered && (
                        <CheckCircle2 size={15} className="badge-mastered" />
                      )}
                    </div>
                  </div>
                  <div className="char-card-glyph">{item.char}</div>
                  <div className={`char-card-pinyin ${toneInfo.textClass}`}>
                    {item.pinyin}
                  </div>
                  <div className="char-card-meaning">{item.meaning}</div>
                </button>

                <div className="char-card-footer">
                  <span className="strokes-chip">
                    {item.strokes > 0 ? `${item.strokes} trazos` : 'Personalizado'}
                  </span>
                  <div className="char-card-mini-btns">
                    <button
                      type="button"
                      className="btn-icon-sm"
                      onClick={() => speakMandarin(item.char, 0.9)}
                      aria-label={`Escuchar ${item.char}`}
                    >
                      <Volume2 size={15} />
                    </button>
                    {item.level === 'Personalizado' && (
                      <button
                        type="button"
                        className="btn-icon-sm"
                        onClick={() => onRemoveCustomChar(item.char)}
                        aria-label={`Eliminar ${item.char}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
