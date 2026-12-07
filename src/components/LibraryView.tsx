import { useRef, useState } from 'react';
import { Copy, Download, Trash2, Upload } from 'lucide-react';
import type {
  EditorialState,
  GameInstance,
  GameType,
  MagazineIssue,
  UILang,
} from '../types/osasun';
import { exportLibraryBundleJson, parseLibraryBundleJson } from '../storage/editorialLibrary';
import { GAME_CATALOG, getGameMeta, UI_COPY } from '../i18n/translations';

interface Props {
  lang: UILang;
  games: GameInstance[];
  magazines: MagazineIssue[];
  onOpenInGenerator: (game: GameInstance) => void;
  onOpenInPlayer: (game: GameInstance) => void;
  onDuplicateGame: (game: GameInstance) => void;
  onDeleteGame: (id: string) => void;
  onDeleteMagazine: (id: string) => void;
  onImportBundle: (games: GameInstance[], magazines: MagazineIssue[]) => void;
}

export function LibraryView({
  lang,
  games,
  magazines,
  onOpenInGenerator,
  onOpenInPlayer,
  onDuplicateGame,
  onDeleteGame,
  onDeleteMagazine,
  onImportBundle,
}: Props) {
  const t = UI_COPY[lang];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'games' | 'magazines'>('games');
  const [filterType, setFilterType] = useState<GameType | 'all'>('all');
  const [filterState, setFilterState] = useState<EditorialState | 'all'>('all');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleLibraryAction = (action: () => void) => {
    setNotice(null);
    try { action(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'No se pudo guardar el cambio.'); }
  };

  const filteredGames = games.filter((g) => {
    if (filterType !== 'all' && g.gameType !== filterType) return false;
    if (filterState !== 'all' && g.editorialState !== filterState) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        g.title.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        g.seed.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportJson = () => {
    const json = exportLibraryBundleJson(games, magazines);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OsasunJokoak-Liburutegia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    setNotice(
      lang === 'eu'
        ? 'Liburutegi osoa JSON formatuan esportatu da.'
        : 'Biblioteca completa exportada en formato JSON reproducible.'
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseLibraryBundleJson(text);
      onImportBundle(parsed.games, parsed.magazines);
      setNotice(
        lang === 'eu'
          ? `Inportatuta: ${parsed.games.length} joko eta ${parsed.magazines.length} aldizkari.`
          : `Importados ${parsed.games.length} juegos y ${parsed.magazines.length} revistas.`
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'JSON errorea');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="border-b-2 border-[#E2D9C8] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#0D7A82]">
            {lang === 'eu'
              ? 'Zure partida eta aldizkarien bilduma'
              : 'Tu colección local de partidas y revistas'}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">
            {t.sections.library}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-white text-[#1B2A32] hover:bg-[#FBF7F0] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {t.common.exportJson}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {t.common.importJson}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </header>

      {notice && (
        <div role="status" className="px-4 py-3 bg-white border border-[#0E4D52] text-sm text-[#0E4D52]">
          {notice}
        </div>
      )}

      {/* Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#E9DFCD] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('games')}
            className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'games' ? 'bg-white text-[#1B2A32] shadow-xs' : 'text-[#51646F]'
            }`}
          >
            {lang === 'eu' ? `Denborapasak (${games.length})` : `Partidas (${games.length})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('magazines')}
            className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'magazines' ? 'bg-white text-[#1B2A32] shadow-xs' : 'text-[#51646F]'
            }`}
          >
            {lang === 'eu' ? `Aldizkariak (${magazines.length})` : `Revistas (${magazines.length})`}
          </button>
        </div>

        {tab === 'games' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label={lang === 'eu' ? 'Bilatu liburutegian' : 'Buscar en biblioteca'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'eu' ? 'Bilatu izenburua edo IDa...' : 'Buscar título o ID...'}
              className="studio-input px-3 py-1.5 text-xs w-52"
            />
            <select
              aria-label="Filter game type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as GameType | 'all')}
              className="studio-input px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <option value="all">{lang === 'eu' ? 'Mekanika guztiak' : 'Todas las mecánicas'}</option>
              {GAME_CATALOG.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.number}. {lang === 'eu' ? m.name_eu : m.name_es}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter editorial state"
              value={filterState}
              onChange={(e) => setFilterState(e.target.value as EditorialState | 'all')}
              className="studio-input px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <option value="all">{lang === 'eu' ? 'Egoera guztiak' : 'Todos los estados'}</option>
              <option value="approved">{t.editorial.approved}</option>
              <option value="reviewed">{t.editorial.reviewed}</option>
              <option value="pending">{t.editorial.pending}</option>
              <option value="draft">{t.editorial.draft}</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'games' ? (
        filteredGames.length === 0 ? (
          <div className="studio-panel p-12 text-center text-sm text-[#51646F]">
            {t.common.noData}
          </div>
        ) : (
          <div className="tile-card divide-y-2 divide-[#F1E8D8] overflow-hidden">
            {filteredGames.map((g) => {
              const meta = getGameMeta(g.gameType);
              return (
                <div
                  key={g.id}
                  className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FBF7F0]/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-mono text-[#51646F]">
                      <span className="font-bold" style={{ color: meta.accentHex }}>
                        {meta.number}. {lang === 'eu' ? meta.name_eu : meta.name_es}
                      </span>{' '}
                      · {g.id} · {t.difficulty[g.difficulty]} ·{' '}
                      <strong className="text-[#0D7A82]">{t.editorial[g.editorialState]}</strong>
                    </div>
                    <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">{g.title}</h2>
                    <div className="text-xs text-[#51646F]">
                      {g.sourceTerms.length} {lang === 'eu' ? 'termino' : 'términos'} ·{' '}
                      {g.createdAt.slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenInPlayer(g)}
                      className="tile-btn px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                      style={{ backgroundColor: meta.accentHex }}
                    >
                      {t.common.openInPlayer}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInGenerator(g)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer"
                    >
                      {t.common.openInGenerator}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLibraryAction(() => onDuplicateGame(g))}
                      aria-label={`${t.common.duplicate} ${g.title}`}
                      className="p-2 rounded-xl border-2 border-[#E2D9C8] text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLibraryAction(() => onDeleteGame(g.id))}
                      aria-label={`${t.common.delete} ${g.title}`}
                      className="p-2 rounded-xl border-2 border-[#E2D9C8] text-[#B42318] hover:border-[#B42318] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : magazines.length === 0 ? (
        <div className="bg-white border border-[#DCE2E5] p-12 text-center text-sm text-[#52626D]">
          {t.common.noData}
        </div>
      ) : (
        <div className="bg-white border border-[#DCE2E5] divide-y divide-[#DCE2E5]">
          {magazines.map((m) => (
            <div key={m.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-mono text-[#52626D]">
                  N.º {m.issueNumber} · {m.format} · {m.colorMode === 'bw' ? 'B/N' : 'Editorial'} ·{' '}
                  {m.gameIds.length+(m.visualPages?.length||0)} {lang === 'eu' ? 'joko' : 'juegos'}
                </div>
                <h2 className="font-serif text-lg font-semibold text-[#172026]">{m.title}</h2>
                <p className="text-xs text-[#52626D]">{m.theme}</p>
              </div>
              <button
                type="button"
                onClick={() => handleLibraryAction(() => onDeleteMagazine(m.id))}
                aria-label={`${t.common.delete} ${m.title}`}
                className="p-2 border border-[#DCE2E5] text-[#B42318] hover:bg-[#B42318]/5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
