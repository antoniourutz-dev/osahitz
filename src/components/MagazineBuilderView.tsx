import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GripVertical,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ColorMode,
  CorpusSnapshot,
  DifficultyLevel,
  GameInstance,
  MagazineIssue,
  PageFormat,
  PrintSettings,
  UILang,
} from '../types/osasun';
import { StudyScopeSelect } from './StudyScopeSelect';
import { validateGame } from '../engines/registry';
import { analyzeMagazineTermOverlap } from '../storage/editorialLibrary';
import { getGameMeta, UI_COPY } from '../i18n/translations';
import { buildExpressMagazineIssue } from '../utils/expressMagazine';
import { PrintSheetPreview } from './PrintSheetPreview';
import { VisualMagazinePreview } from './VisualMagazinePreview';
import { createVisualMagazinePage, validateVisualMagazinePages, visualPageTitle } from '../data/visualMagazine';
import { visualCards, searchVisualCards, practiceVisualCards, VISUAL_GROUPS, newVisualSeed, selectVisualSource, visualSourceOptions, type VisualSource } from '../data/visualLexicon';
import type { VisualGroup } from '../data/visualPilot';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  savedGames: GameInstance[];
  savedMagazines: MagazineIssue[];
  printSettings: PrintSettings;
  onSaveMagazine: (issue: MagazineIssue) => void;
  onRegisterGeneratedGames: (games: GameInstance[]) => void;
  onNavigateReview: () => void;
}

function createBlankIssue(): MagazineIssue {
  const now = new Date().toISOString();
  return {
    id: `MAG-${Date.now().toString(36).toUpperCase()}`,
    title: 'Osasun Jokoak · Monografiko Sanitarioa',
    issueNumber: '01',
    theme: 'Osakidetza · Hiztegi Klinikoa eta Euskara',
    subtitle: 'Denborapasa linguistikoak paperean eta pantailan ebazteko',
    specialties: ['Kardiologia', 'Erizaintza', 'Larrialdiak'],
    difficulty: 'mixta',
    format: 'A4',
    colorMode: 'bw',
    includeAnswerKey: true,
    allowPedagogicalRepetition: false,
    gameIds: [],
    editorialState: 'draft',
    createdAt: now,
    updatedAt: now,
  };
}

export function MagazineBuilderView({
  lang,
  corpus,
  savedGames,
  savedMagazines,
  printSettings,
  onSaveMagazine,
  onRegisterGeneratedGames,
  onNavigateReview,
}: Props) {
  const t = UI_COPY[lang];
  const [issue, setIssue] = useState<MagazineIssue>(() => {
    if (savedMagazines.length > 0) return savedMagazines[0];
    const blank = createBlankIssue();
    const approvedIds = savedGames
      .filter((g) => g.editorialState === 'approved')
      .slice(0, 3)
      .map((g) => g.id);
    return { ...blank, gameIds: approvedIds };
  });

  const [onlyApproved, setOnlyApproved] = useState(true);
  const [previewSectionIdx, setPreviewSectionIdx] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyExport, setBusyExport] = useState(false);
  const [expressTheme, setExpressTheme] = useState<string>('all');
  const [expressDiff, setExpressDiff] = useState<DifficultyLevel>('ertaina');
  const [visualGroup,setVisualGroup]=useState<VisualGroup|'all'>('all');
  const [visualSource,setVisualSource]=useState<VisualSource>('mixed');
  const visualCatalogue=useMemo(()=>practiceVisualCards(visualCards(corpus,'all')),[corpus]);
  const visualSelection=useMemo(()=>selectVisualSource(visualCatalogue,visualSource),[visualCatalogue,visualSource]);

  const handleGenerateExpressIssue = () => {
    setErrorMsg(null);
    try {
      const built = buildExpressMagazineIssue(corpus, {
        themeGroupId: expressTheme,
        difficulty: expressDiff,
        format: issue.format,
        colorMode: issue.colorMode,
        lang,
      });
      onRegisterGeneratedGames(built.games);
      onSaveMagazine(built.issue);
      setIssue(built.issue);
      setPreviewSectionIdx(0);
      setStatusMsg(
        lang === 'eu'
          ? `Kuaderno Espresa sortuta (${built.games.length} denborapasa + soluzionarioa). Berrikuspen editorialaren zain.`
          : `Cuaderno Exprés generado (${built.games.length} pasatiempos + solucionario). Pendiente de revisión editorial.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Ezin izan da kuaderno espresa sortu.'
      );
    }
  };

  const selectedGames = useMemo(
    () =>
      issue.gameIds
        .map((id) => savedGames.find((g) => g.id === id))
        .filter((g): g is GameInstance => Boolean(g)),
    [issue.gameIds, savedGames]
  );

  const visualPages=issue.visualPages||[];
  const totalActivities=selectedGames.length+visualPages.length;
  const addVisualPage=(kind:'sheet'|'crossword')=>{
    setErrorMsg(null);setStatusMsg(null);
    try{
      if(visualPages.length>=24)throw Error(lang==='eu'?'24 irudi-orri gehienez.':'Máximo 24 páginas visuales.');
      const used=new Set([...selectedGames.flatMap(g=>g.sourceTerms.map(t=>t.code)),...visualPages.flatMap(p=>p.terms.map(t=>t.code))]);
      const pool=searchVisualCards(visualSelection,'',visualGroup).filter(c=>issue.allowPedagogicalRepetition||!used.has(c.code));
      const page=createVisualMagazinePage(pool,kind,newVisualSeed());
      setIssue(prev=>({...prev,visualPages:[...(prev.visualPages||[]),page],editorialState:'draft'}));
      setPreviewSectionIdx(2+selectedGames.length+visualPages.length);
    }catch(error){setErrorMsg(error instanceof Error?error.message:'Error al generar la página visual.');}
  };
  const removeVisualPage=(id:string)=>setIssue(prev=>({...prev,visualPages:(prev.visualPages||[]).filter(p=>p.id!==id),editorialState:'draft'}));
  const moveVisualPage=(index:number,delta:number)=>setIssue(prev=>{const pages=[...(prev.visualPages||[])],target=index+delta;if(target<0||target>=pages.length)return prev;[pages[index],pages[target]]=[pages[target],pages[index]];return {...prev,visualPages:pages,editorialState:'draft'};});
  const unapprovedInIssue = useMemo(
    () => selectedGames.filter((g) => g.editorialState !== 'approved'),
    [selectedGames]
  );

  const overlap = useMemo(
    () => analyzeMagazineTermOverlap(selectedGames),
    [selectedGames]
  );

  // Content sections are not physical pages; the PDF exporter computes pagination.
  const totalPreviewSections =
    2 + totalActivities + (issue.includeAnswerKey ? totalActivities : 0);
  const safeSectionIdx = Math.min(previewSectionIdx, Math.max(0, totalPreviewSections - 1));

  const addGame = (gameId: string) => {
    if (issue.gameIds.includes(gameId)) return;
    setIssue((prev) => ({ ...prev, gameIds: [...prev.gameIds, gameId] }));
  };

  const removeGame = (gameId: string) => {
    setIssue((prev) => ({ ...prev, gameIds: prev.gameIds.filter((id) => id !== gameId) }));
  };

  const moveGame = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= issue.gameIds.length) return;
    setIssue((prev) => {
      const next = prev.gameIds.slice();
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, gameIds: next };
    });
  };

  const handleSave = () => {
    const saved: MagazineIssue = {
      ...issue,
      editorialState: visualPages.length === 0 && unapprovedInIssue.length === 0 && selectedGames.length > 0 && selectedGames.every((game) => validateGame(game).valid) ? 'approved' : 'draft',
      updatedAt: new Date().toISOString(),
    };
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      validateVisualMagazinePages(saved.visualPages,visualCatalogue);
      onSaveMagazine(saved);
      setIssue(saved);
      setStatusMsg(
        lang === 'eu'
          ? `Aldizkaria liburutegian gorde da (${totalActivities} denborapasa).`
          : `Revista guardada en la biblioteca (${totalActivities} pasatiempos).`
      );
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo guardar la revista.');
    }
  };

  const handleDownloadPdf = async () => {
    setErrorMsg(null);
    if (!totalActivities) {
      setErrorMsg(
        lang === 'eu'
          ? 'Gehitu gutxienez denborapasa bat aldizkaria deskargatzeko.'
          : 'Añade al menos un pasatiempo antes de exportar la revista.'
      );
      return;
    }
    if (unapprovedInIssue.length > 0) {
      setErrorMsg(
        lang === 'eu'
          ? 'Aldizkari definitiborako beharrezkoa da joko guztiak Berrikuspen editorialean onartzea.'
          : 'Exige aprobación editorial de todas las partidas pendientes antes de emitir la revista definitiva.'
      );
      return;
    }
    setStatusMsg(null);setBusyExport(true);
    try {
      validateVisualMagazinePages(issue.visualPages,visualCatalogue);
      const { downloadMagazinePdf } = await import('../exporters/pdfExporter');
      await downloadMagazinePdf(issue, selectedGames, printSettings, lang);
      setStatusMsg(
        lang === 'eu'
          ? 'Aldizkari osoaren PDF bektoriala deskargatu da.'
          : 'PDF de la revista completa descargado.'
      );
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo exportar la revista.');
    } finally {setBusyExport(false);}
  };

  const handleDownloadWord = async () => {
    setErrorMsg(null);
    if (!totalActivities) {
      setErrorMsg(
        lang === 'eu'
          ? 'Gehitu gutxienez denborapasa bat Word fitxategia sortzeko.'
          : 'Añade al menos un pasatiempo antes de exportar.'
      );
      return;
    }
    if (unapprovedInIssue.length > 0) {
      setErrorMsg(
        lang === 'eu'
          ? 'Onartu berrikusteko dauden jokoak Berrikuspen editorialean aldizkaria deskargatu aurretik.'
          : 'Aprueba las partidas pendientes en Revisión editorial antes de generar la revista final.'
      );
      return;
    }
    setBusyExport(true);
    try {
      validateVisualMagazinePages(issue.visualPages,visualCatalogue);
      const { downloadMagazineWord } = await import('../exporters/wordExporter');
      await downloadMagazineWord(issue, selectedGames, printSettings, lang);
      setStatusMsg(
        lang === 'eu'
          ? 'Aldizkari osoaren Word editagarria deskargatu da.'
          : 'Documento Word editable de la revista completa descargado.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Word export error');
    } finally {
      setBusyExport(false);
    }
  };

  const candidateGames = savedGames.filter((g) =>
    onlyApproved ? g.editorialState === 'approved' : true
  );

  const effectivePrintSettings: PrintSettings = {
    ...printSettings,
    format: issue.format,
    colorMode: issue.colorMode,
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="border-b-2 border-[#E2D9C8] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#E85D4A]">
            {lang === 'eu' ? 'Aldizkari eta kuaderno inprimagarriak · A4 / A5' : 'Cuadernos y revistas imprimibles · A4 / A5'}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">
            {t.sections.magazine}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Aldizkaria gorde' : 'Guardar revista'}
          </button>
          <button
            type="button"
            disabled={busyExport}
            onClick={handleDownloadPdf}
            className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#E85D4A] text-white hover:bg-[#D64B38] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Aldizkaria PDF' : 'Descargar PDF'}
          </button>
          <button
            type="button"
            disabled={busyExport}
            onClick={handleDownloadWord}
            className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Aldizkaria Word' : 'Descargar Word'}
          </button>
        </div>
      </header>

      {errorMsg && (
        <div role="alert" className="p-4 bg-white border border-[#B42318] text-sm text-[#B42318] flex flex-wrap items-center justify-between gap-3">
          <span>{errorMsg}</span>
          {unapprovedInIssue.length > 0 && (
            <button
              type="button"
              onClick={onNavigateReview}
              className="text-xs font-semibold underline cursor-pointer"
            >
              {lang === 'eu' ? 'Berrikuspen editorialera joan →' : 'Ir a Revisión editorial →'}
            </button>
          )}
        </div>
      )}

      {statusMsg && !errorMsg && (
        <div role="status" className="px-4 py-3 rounded-xl bg-[#E6F6F0] border-2 border-[#15805E] text-sm font-semibold text-[#065F46]">
          {statusMsg}
        </div>
      )}

      {/* 1-CLICK EXPRESS MAGAZINE GENERATOR BAR */}
      <section className="tile-card p-5 bg-[#FEF3C7]/45 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <p className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-[#1B2A32]">
            <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            {lang === 'eu'
              ? 'Kuaderno Espresa (4 denborapasa klik bakarrean)'
              : 'Cuaderno Exprés (4 pasatiempos en 1 clic)'}
          </p>
          <p className="text-xs text-[#51646F]">
            {lang === 'eu'
              ? 'Gurutzegrama + Hitz-multzoak + Hexahitz + Erroska azal, aurkibide eta soluzionarioarekin.'
              : 'Crucigrama + Conexiones 4×4 + Panal + El Rosco con portada, sumario y solucionario.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StudyScopeSelect compact lang={lang} corpus={corpus} value={expressTheme} onChange={setExpressTheme} />

          <select
            aria-label={lang === 'eu' ? 'Kuadernoaren maila' : 'Nivel del cuaderno'}
            value={expressDiff}
            onChange={(e) => setExpressDiff(e.target.value as DifficultyLevel)}
            className="px-3 py-2 rounded-xl border-2 border-[#1B2A32] bg-white text-xs font-bold text-[#1B2A32] cursor-pointer"
          >
            <option value="oinarrizkoa">{lang === 'eu' ? 'Lasai' : 'Relajado'}</option>
            <option value="ertaina">{lang === 'eu' ? 'Erronka' : 'Desafío'}</option>
            <option value="aurreratua">{lang === 'eu' ? 'Aditua' : 'Experto'}</option>
          </select>

          <button
            type="button"
            onClick={handleGenerateExpressIssue}
            className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Kuadernoa sortu' : 'Generar cuaderno'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-8 items-start">
        {/* LEFT EDITOR CONTROLS */}
        <aside className="xl:col-span-5 min-w-0 space-y-6">
          {/* Edition Metadata */}
          <div className="tile-card p-5 space-y-4">
            <h2 className="font-display text-lg font-extrabold text-[#1B2A32] border-b-2 border-[#F1E8D8] pb-2">
              {lang === 'eu' ? 'Edizioaren ezarpenak' : 'Datos de la edición'}
            </h2>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3">
              <div className="min-[420px]:col-span-2 space-y-1">
                <label htmlFor="mag-title" className="block text-xs font-semibold">
                  {lang === 'eu' ? 'Aldizkariaren izenburua' : 'Título de la revista'}
                </label>
                <input
                  id="mag-title"
                  type="text"
                  value={issue.title}
                  onChange={(e) => setIssue((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#DCE2E5] text-sm bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="mag-num" className="block text-xs font-semibold">
                  {lang === 'eu' ? 'Zk.' : 'Edición n.º'}
                </label>
                <input
                  id="mag-num"
                  type="text"
                  value={issue.issueNumber}
                  onChange={(e) => setIssue((p) => ({ ...p, issueNumber: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#DCE2E5] font-mono text-sm bg-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="mag-theme" className="block text-xs font-semibold">
                {lang === 'eu' ? 'Gai sanitarioa / azpititulua' : 'Temática sanitaria / subtítulo'}
              </label>
              <input
                id="mag-theme"
                type="text"
                value={issue.theme}
                onChange={(e) => setIssue((p) => ({ ...p, theme: e.target.value }))}
                className="w-full px-3 py-2 border border-[#DCE2E5] text-sm bg-white"
              />
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="mag-format" className="block text-xs font-semibold">
                  {lang === 'eu' ? 'Formatua' : 'Formato'}
                </label>
                <select
                  id="mag-format"
                  value={issue.format}
                  onChange={(e) => setIssue((p) => ({ ...p, format: e.target.value as PageFormat }))}
                  className="w-full px-2.5 py-2 border border-[#DCE2E5] text-xs bg-white cursor-pointer"
                >
                  <option value="A4">A4</option>
                  <option value="A5">A5</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="mag-color" className="block text-xs font-semibold">
                  {lang === 'eu' ? 'Kolorea' : 'Color'}
                </label>
                <select
                  id="mag-color"
                  value={issue.colorMode}
                  onChange={(e) => setIssue((p) => ({ ...p, colorMode: e.target.value as ColorMode }))}
                  className="w-full px-2.5 py-2 border border-[#DCE2E5] text-xs bg-white cursor-pointer"
                >
                  <option value="bw">{lang === 'eu' ? 'Zuri-beltza' : 'Blanco y negro'}</option>
                  <option value="editorial">{lang === 'eu' ? 'Kolore editoriala' : 'Color editorial'}</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="mag-diff" className="block text-xs font-semibold">
                  {lang === 'eu' ? 'Zailtasuna' : 'Dificultad'}
                </label>
                <select
                  id="mag-diff"
                  value={issue.difficulty}
                  onChange={(e) =>
                    setIssue((p) => ({ ...p, difficulty: e.target.value as DifficultyLevel | 'mixta' }))
                  }
                  className="w-full px-2.5 py-2 border border-[#DCE2E5] text-xs bg-white cursor-pointer"
                >
                  <option value="mixta">{lang === 'eu' ? 'Mistoa' : 'Mixta'}</option>
                  <option value="oinarrizkoa">{t.difficulty.oinarrizkoa}</option>
                  <option value="ertaina">{t.difficulty.ertaina}</option>
                  <option value="aurreratua">{t.difficulty.aurreratua}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={issue.includeAnswerKey}
                  onChange={(e) => setIssue((p) => ({ ...p, includeAnswerKey: e.target.checked }))}
                />
                <span>
                  {lang === 'eu'
                    ? 'Soluzionario osoa amaieran gehitu'
                    : 'Incluir solucionario completo al final'}
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={issue.allowPedagogicalRepetition}
                  onChange={(e) =>
                    setIssue((p) => ({ ...p, allowPedagogicalRepetition: e.target.checked }))
                  }
                />
                <span>
                  {lang === 'eu'
                    ? 'Errepikapen pedagogikoa baimendu mekanika ezberdinen artean'
                    : 'Programar repetición pedagógica controlada entre mecánicas distintas'}
                </span>
              </label>
            </div>
          </div>

          {/* Ordered Pages (Drag & Drop + Accessible Up/Down) */}
          <div className="studio-panel p-5 space-y-3">
            <div className="flex items-baseline justify-between border-b-2 border-[#F1E8D8] pb-2">
              <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
                {lang === 'eu' ? 'Orrialdeen ordena' : 'Orden de pasatiempos'} ({selectedGames.length})
              </h2>
              <span className="text-[11px] font-mono text-[#51646F]">
                {lang === 'eu' ? 'Arrastatu edo mugitu' : 'Arrastrar o mover'}
              </span>
            </div>

            {selectedGames.length === 0 ? (
              <p className="text-xs text-[#52626D] py-4">
                {lang === 'eu'
                  ? 'Gehitu jokoak beheko liburutegitik aldizkaria osatzeko.'
                  : 'Añade partidas desde la lista inferior para maquetar el cuaderno.'}
              </p>
            ) : (
              <ul className="divide-y divide-[#DCE2E5]">
                {selectedGames.map((g, idx) => {
                  const meta = getGameMeta(g.gameType);
                  return (
                    <li
                      key={g.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          moveGame(dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-4 h-4 text-[#52626D] shrink-0 cursor-grab" aria-hidden="true" />
                        <span className="font-mono text-[#0E4D52] font-semibold">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium text-[#172026] truncate">{g.title}</div>
                          <div className="text-[11px] text-[#52626D] font-mono">
                            {meta.number} · {t.editorial[g.editorialState]}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveGame(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label={`Move ${g.title} up`}
                          className="touch-target min-w-11 p-1.5 border border-[#DCE2E5] hover:bg-[#FAF8F4] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveGame(idx, idx + 1)}
                          disabled={idx === selectedGames.length - 1}
                          aria-label={`Move ${g.title} down`}
                          className="touch-target min-w-11 p-1.5 border border-[#DCE2E5] hover:bg-[#FAF8F4] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeGame(g.id)}
                          aria-label={`Remove ${g.title}`}
                          className="touch-target min-w-11 p-1.5 border border-[#DCE2E5] text-[#B42318] hover:bg-[#B42318]/5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Term Overlap / Pedagogical Repetition Analysis */}
            {selectedGames.length > 1 && (
              <div className="pt-3 border-t border-[#DCE2E5] text-xs space-y-1">
                <div className="font-mono text-[#52626D] tabular-nums">
                  {lang === 'eu'
                    ? `Lexikoa: ${overlap.uniqueTermCodes} termino bakar · ${overlap.repeatedTerms.length} errepikatu`
                    : `Léxico: ${overlap.uniqueTermCodes} términos únicos · ${overlap.repeatedTerms.length} repetidos`}
                </div>
                {overlap.repeatedTerms.length > 0 && (
                  <p className="text-[11px] text-[#52626D]">
                    {issue.allowPedagogicalRepetition
                      ? lang === 'eu'
                        ? 'Errepikapen pedagogiko aktiboa: '
                        : 'Repetición pedagógica programada: '
                      : lang === 'eu'
                        ? 'Ohartarazpena — termino errepikatuak: '
                        : 'Aviso — términos repetidos entre páginas: '}
                    {overlap.repeatedTerms
                      .slice(0, 5)
                      .map((r) => `${r.lemma} (×${r.appearances.length})`)
                      .join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="studio-panel p-4 sm:p-5 space-y-3" data-testid="visual-magazine-builder">
            <h2 className="font-display text-lg font-extrabold">{lang==='eu'?'Iruditegia · irudi-orriak':'Diccionario visual · páginas visuales'}</h2>
            <p className="text-xs text-[#51646F]">{lang==='eu'?'Gehitu irudi bidezko fitxak eta gurutzegramak. Laneko zirriborroa: berrikuspen bisuala egiteke.':'Añade fichas y crucigramas con imágenes. Borrador didáctico: revisión visual pendiente.'}</p>
            <label className="block text-xs font-bold" htmlFor="magazine-visual-source">{lang==='eu'?'Irudi-bilduma':'Colección de imágenes'}</label>
            <select id="magazine-visual-source" className="studio-input w-full min-h-11 px-2" value={visualSource} onChange={e=>{setVisualSource(e.target.value as VisualSource);setVisualGroup('all');}}>{visualSourceOptions(visualCatalogue).map(s=><option key={s.id} value={s.id}>{lang==='eu'?s.eu:s.es} ({selectVisualSource(visualCatalogue,s.id).length})</option>)}</select>
            <label className="block text-xs font-bold" htmlFor="magazine-visual-group">{lang==='eu'?'Arloa':'Categoría visual'}</label>
            <select id="magazine-visual-group" value={visualGroup} onChange={e=>setVisualGroup(e.target.value as VisualGroup|'all')} className="studio-input w-full min-h-11 px-2">
              <option value="all">{lang==='eu'?'Arlo guztiak':'Todas las categorías'} ({visualSelection.length})</option>
              {VISUAL_GROUPS.filter(g=>visualSelection.some(c=>c.group===g.id)).map(g=><option key={g.id} value={g.id}>{lang==='eu'?g.eu:g.es} ({visualSelection.filter(c=>c.group===g.id).length})</option>)}
            </select>
            <div className="flex flex-wrap gap-2"><button type="button" data-testid="magazine-add-visual-sheet" onClick={()=>addVisualPage('sheet')} className="tile-btn min-h-11 px-3 py-2 text-xs font-bold bg-[#E6F5F6] cursor-pointer">+ {lang==='eu'?'Irudi-fitxa':'Ficha visual'}</button><button type="button" data-testid="magazine-add-visual-crossword" onClick={()=>addVisualPage('crossword')} className="tile-btn min-h-11 px-3 py-2 text-xs font-bold bg-[#E6F5F6] cursor-pointer">+ {lang==='eu'?'Irudi-gurutzegrama':'Crucigrama visual'}</button></div>
            {visualPages.length>0&&<div className="space-y-2"><p className="text-xs text-[#51646F]">{lang==='eu'?'Ohiko jokoen ondoren':'Después de los pasatiempos habituales'} · {visualPages.length}</p>{visualPages.map((page,index)=><div key={page.id} className="flex flex-wrap items-center gap-1 border-t border-[#D6DDE0] pt-2"><button type="button" className="text-left min-w-0 flex-1 text-xs font-bold text-[#0D7A82] min-h-11" onClick={()=>setPreviewSectionIdx(2+selectedGames.length+index)}>{visualPageTitle(page,lang)} · {page.terms.length}</button><button aria-label={lang==='eu'?'Gora':'Subir'} disabled={index===0} onClick={()=>moveVisualPage(index,-1)} className="min-w-11 min-h-11 disabled:opacity-40"><ArrowUp className="w-4 h-4 mx-auto"/></button><button aria-label={lang==='eu'?'Behera':'Bajar'} disabled={index===visualPages.length-1} onClick={()=>moveVisualPage(index,1)} className="min-w-11 min-h-11 disabled:opacity-40"><ArrowDown className="w-4 h-4 mx-auto"/></button><button aria-label={lang==='eu'?'Kendu irudi-orria':'Eliminar página visual'} onClick={()=>removeVisualPage(page.id)} className="min-w-11 min-h-11 text-[#B42318]"><Trash2 className="w-4 h-4 mx-auto"/></button></div>)}</div>}
          </div>
          {/* Available Games Picker */}
          <div className="studio-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-[#F1E8D8] pb-2">
              <h2 className="font-display text-base font-extrabold text-[#1B2A32]">
                {lang === 'eu' ? 'Liburutegitik gehitu' : 'Añadir desde biblioteca'}
              </h2>
              <label className="flex items-center gap-1.5 text-[11px] text-[#52626D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyApproved}
                  onChange={(e) => setOnlyApproved(e.target.checked)}
                />
                <span>{lang === 'eu' ? 'Onartuak soilik' : 'Solo aprobados'}</span>
              </label>
            </div>
            <div className="divide-y divide-[#DCE2E5] max-h-56 overflow-y-auto">
              {candidateGames.map((g) => {
                const already = issue.gameIds.includes(g.id);
                return (
                  <div key={g.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-[#172026] truncate">{g.title}</div>
                      <div className="text-[11px] font-mono text-[#52626D]">
                        {g.id} · {t.editorial[g.editorialState]}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={already}
                      onClick={() => addGame(g.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#0E4D52] text-[#0E4D52] text-[11px] font-medium hover:bg-[#0E4D52]/5 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      {already
                        ? lang === 'eu'
                          ? 'Barne'
                          : 'Añadido'
                        : lang === 'eu'
                          ? 'Gehitu'
                          : 'Añadir'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RIGHT PAGE-BY-PAGE MAGAZINE PREVIEW */}
        <section className="xl:col-span-7 min-w-0 space-y-4">
          <p className="text-xs text-[#52626D]">
            {lang === 'eu'
              ? 'Edukiaren aurrebista, atalka. PDFak kalkulatzen ditu benetako orrialdeak eta aurkibidea.'
              : 'Vista del contenido por secciones. El PDF calcula las páginas reales y su índice al exportar.'}
          </p>
          <div className="bg-white border border-[#DCE2E5] px-5 py-3 flex items-center justify-between">
            <span className="text-xs font-mono text-[#52626D] tabular-nums">
              {lang === 'eu' ? 'Atala' : 'Sección'} {safeSectionIdx + 1} / {totalPreviewSections} ·{' '}
              {safeSectionIdx === 0
                ? lang === 'eu'
                  ? 'Azala'
                  : 'Portada'
                : safeSectionIdx === 1
                  ? lang === 'eu'
                    ? 'Aurkibidea'
                    : 'Sumario'
                  : safeSectionIdx < 2 + totalActivities
                    ? lang === 'eu'
                      ? 'Denborapasa'
                      : 'Pasatiempo'
                    : lang === 'eu'
                      ? 'Soluzionarioa'
                      : 'Solucionario'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeSectionIdx === 0}
                onClick={() => setPreviewSectionIdx((i) => Math.max(0, i - 1))}
                aria-label={lang === 'eu' ? 'Aurreko atala' : 'Sección anterior'}
                className="touch-target min-w-11 p-1.5 border border-[#DCE2E5] hover:bg-[#FAF8F4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safeSectionIdx >= totalPreviewSections - 1}
                onClick={() => setPreviewSectionIdx((i) => Math.min(totalPreviewSections - 1, i + 1))}
                aria-label={lang === 'eu' ? 'Hurrengo atala' : 'Sección siguiente'}
                className="touch-target min-w-11 p-1.5 border border-[#DCE2E5] hover:bg-[#FAF8F4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Page 0: Editorial Cover */}
          {safeSectionIdx === 0 && (
            <article className="bg-white border-2 border-[#1B2A32] rounded-2xl p-3 sm:p-11 min-h-[360px] sm:min-h-[640px] flex flex-col justify-between shadow-[0_6px_0_0_#1B2A32]">
              <div
                className={`border-2 p-3 sm:p-10 flex-1 flex flex-col justify-between rounded-xl ${
                  issue.colorMode === 'bw'
                    ? 'border-[#1B2A32] bg-white'
                    : 'border-[#1B2A32] bg-[#FBF7F0]'
                }`}
              >
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1B2A32] pb-3">
                    <span
                      className={`text-xs font-mono font-extrabold uppercase tracking-widest ${
                        issue.colorMode === 'bw' ? 'text-black' : 'text-[#0D7A82]'
                      }`}
                    >
                      {printSettings.collectionName}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-mono text-xs font-extrabold ${
                        issue.colorMode === 'bw'
                          ? 'border border-black text-black'
                          : 'bg-[#E85D4A] text-white'
                      }`}
                    >
                      N.º {issue.issueNumber}
                    </span>
                  </div>

                  <div className="space-y-3 pt-2">
                    <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B2A32] leading-[1.08] tracking-tight">
                      {issue.title}
                    </h2>
                    <p className="text-base font-semibold text-[#51646F]">{issue.theme}</p>
                  </div>

                  {totalActivities > 0 && (
                    <div className="pt-4 space-y-2">
                      <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#51646F]">
                        {lang === 'eu' ? 'Edizio honetan barne' : 'Incluye en esta edición'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedGames.slice(0, 6).map((g, i) => {
                          const gm = getGameMeta(g.gameType);
                          return (
                            <div
                              key={g.id}
                              className="px-3 py-2 rounded-lg border border-[#1B2A32]/25 bg-white text-xs font-bold text-[#1B2A32] flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                {String(i + 1).padStart(2, '0')}. {lang === 'eu' ? gm.name_eu : gm.name_es}
                              </span>

                            </div>
                          );
                        })}
                        {visualPages.slice(0,Math.max(0,6-selectedGames.length)).map((p,i)=><div key={p.id} className="px-3 py-2 rounded-lg border bg-white text-xs font-bold">{String(selectedGames.length+i+1).padStart(2,'0')}. {visualPageTitle(p,lang)}</div>)}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t-2 border-[#1B2A32] pt-4 mt-6 flex flex-wrap items-baseline justify-between gap-2 text-xs font-mono font-bold text-[#1B2A32]">
                  <span>
                    {totalActivities}{' '}
                    {lang === 'eu' ? 'osasun-denborapasa' : 'pasatiempos sanitarios'}
                    {issue.includeAnswerKey
                      ? lang === 'eu'
                        ? ' + soluzionarioa'
                        : ' + solucionario'
                      : ''}
                  </span>
                  <span>
                    {issue.format} · {issue.colorMode === 'bw' ? 'B/N' : 'Color Editorial'}
                  </span>
                </div>
              </div>
            </article>
          )}

          {/* Page 1: Table of Contents */}
          {safeSectionIdx === 1 && (
            <article className="bg-white border border-[#DCE2E5] p-10 min-h-[680px] flex flex-col justify-between shadow-sm">
              <div className="space-y-6">
                <h2 className="font-serif text-3xl font-semibold text-[#172026] border-b border-[#172026] pb-3">
                  {lang === 'eu' ? 'Aurkibidea' : 'Sumario'}
                </h2>
                <ol className="divide-y divide-[#DCE2E5] text-sm">
                  {selectedGames.map((g, idx) => (
                    <li key={g.id} className="py-3 flex items-baseline justify-between gap-4">
                      <span>
                        <strong className="font-mono text-[#0E4D52] mr-3">
                          {String(idx + 1).padStart(2, '0')}.
                        </strong>
                        {g.title}
                      </span>

                    </li>
                  ))}
                  {visualPages.map((p,i)=><li key={p.id} className="py-3 text-sm"><strong className="font-mono text-[#0E4D52] mr-3">{String(selectedGames.length+i+1).padStart(2,'0')}.</strong>{visualPageTitle(p,lang)}</li>)}
                  {issue.includeAnswerKey && (
                    <li className="py-3 flex items-baseline justify-between gap-4 font-semibold text-[#0E4D52]">
                      <span>{lang === 'eu' ? 'Soluzionarioa' : 'Solucionario completo'}</span>

                    </li>
                  )}
                </ol>
              </div>

            </article>
          )}

          {/* Puzzle Pages & Answer Key Pages */}
          {safeSectionIdx >= 2 &&
            (() => {
              const offset = safeSectionIdx - 2;
              const isAnswerKey = offset >= totalActivities;
              const itemIndex=isAnswerKey?offset-totalActivities:offset;
              if(itemIndex>=selectedGames.length){const page=visualPages[itemIndex-selectedGames.length];return page?<VisualMagazinePreview page={page} settings={effectivePrintSettings} teacher={isAnswerKey} lang={lang} available={visualCatalogue}/>:null;}
              const game = selectedGames[itemIndex];
              if (!game) return null;
              return (
                <PrintSheetPreview
                  game={game}
                  settings={effectivePrintSettings}
                  teacher={isAnswerKey}
                  lang={lang}
                />
              );
            })()}
        </section>
      </div>
    </div>
  );
}
