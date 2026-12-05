import { useState } from 'react';
import type { ColorMode, PageFormat, PrintSettings, UILang } from '../types/osasun';
import { UI_COPY } from '../i18n/translations';

interface Props {
  lang: UILang;
  settings: PrintSettings;
  onChange: (next: PrintSettings) => void;
}

export function PrintSettingsView({ lang, settings, onChange }: Props) {
  const t = UI_COPY[lang];
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const update = <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => {
    setErrorMsg(null);
    try { onChange({ ...settings, [key]: value }); }
    catch (error) { setErrorMsg(error instanceof Error ? error.message : 'No se pudo guardar la configuración.'); }
  };

  return (
    <div className="space-y-8 pb-16 max-w-3xl">
      <header className="border-b-2 border-[#E2D9C8] pb-5 space-y-1">
        <p className="text-xs font-bold text-[#0D7A82]">
          {lang === 'eu'
            ? 'PDF bektoriala · Word editagarria · Zuri-beltzean garbia'
            : 'PDF vectorial · Word editable · Optimizado para blanco y negro'}
        </p>
        <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">
          {t.sections.print}
        </h1>
        <p className="text-sm text-[#52626D]">{lang === 'eu' ? 'Aldaketak automatikoki gordetzen dira. Deskargatu PDF edo Word fitxategia tailerretik edo aldizkaritik; bereizi ikaslearen fitxa eta erantzunak.' : 'Los cambios se guardan automáticamente. Descarga el PDF o Word desde el taller o la revista y elige ficha del alumno o solucionario.'}</p>
      </header>

      {errorMsg && <p role="alert" className="text-sm text-[#B42318]">{errorMsg}</p>}
      <div className="tile-card p-6 space-y-6">
        <div className="space-y-1.5">
          <label htmlFor="print-collection" className="block text-xs font-bold text-[#1B2A32]">
            {lang === 'eu' ? 'Bildumaren izena (goiburua eta oina)' : 'Nombre de la colección (encabezado y pie)'}
          </label>
          <input
            id="print-collection"
            type="text"
            value={settings.collectionName}
            onChange={(e) => update('collectionName', e.target.value)}
            className="studio-input w-full px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="print-format" className="block text-xs font-bold text-[#1B2A32]">
              {lang === 'eu' ? 'Orriaren formatua' : 'Formato de página'}
            </label>
            <select
              id="print-format"
              value={settings.format}
              onChange={(e) => update('format', e.target.value as PageFormat)}
              className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="A5">A5 (148 × 210 mm)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="print-color" className="block text-xs font-bold text-[#1B2A32]">
              {lang === 'eu' ? 'Inprimatze-kolorea' : 'Modo cromático'}
            </label>
            <select
              id="print-color"
              value={settings.colorMode}
              onChange={(e) => update('colorMode', e.target.value as ColorMode)}
              className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
            >
              <option value="bw">{lang === 'eu' ? 'Zuri-beltza (kontraste altua)' : 'Blanco y negro (alto contraste)'}</option>
              <option value="editorial">{lang === 'eu' ? 'Petrolio eta urdin editoriala' : 'Verde petróleo y azul editorial'}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="print-scale" className="block text-xs font-bold text-[#1B2A32]">
              {lang === 'eu' ? 'Tipografia-tamaina' : 'Escala tipográfica'}
            </label>
            <select
              id="print-scale"
              value={settings.fontScale}
              onChange={(e) => update('fontScale', e.target.value as 'standard' | 'large')}
              className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
            >
              <option value="standard">{lang === 'eu' ? 'Estandarra' : 'Estándar'}</option>
              <option value="large">{lang === 'eu' ? 'Handitua (irakurgarritasuna)' : 'Ampliada (alta legibilidad)'}</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#DCE2E5] text-sm text-[#172026]">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showProvenance}
              onChange={(e) => update('showProvenance', e.target.checked)}
            />
            <span>
              {lang === 'eu'
                ? 'Erakutsi jatorri-erreferentziak (Oposik / Demo kodeak)'
                : 'Incluir referencias de procedencia (códigos Oposik / Demo)'}
            </span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showDifficulty}
              onChange={(e) => update('showDifficulty', e.target.checked)}
            />
            <span>
              {lang === 'eu' ? 'Erakutsi zailtasun-maila goiburuan' : 'Mostrar nivel de dificultad en el encabezado'}
            </span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showSpecialty}
              onChange={(e) => update('showSpecialty', e.target.checked)}
            />
            <span>
              {lang === 'eu' ? 'Erakutsi espezialitate hautatuak' : 'Mostrar especialidades sanitarias seleccionadas'}
            </span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#DCE2E5] text-xs text-[#52626D] space-y-1">
          <p>
            {lang === 'eu'
              ? 'Berme editoriala: ikaslearen PDF eta Word fitxategiak guztiz hutsik sortzen dira beti, pantailako partida ebatzita egon arren, ezkutuko metadatu edo geruzarik gabe.'
              : 'Garantía editorial: los documentos PDF y Word del estudiante se generan siempre completamente limpios de respuestas, incluso si la partida online está resuelta, sin capas ocultas ni metadatos con soluciones.'}
          </p>
        </div>
      </div>
    </div>
  );
}
