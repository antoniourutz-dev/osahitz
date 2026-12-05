import { useMemo, useId } from 'react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { BROAD_SPECIALTY_GROUPS } from '../data/oposikAdapter';
import { STUDY_AREAS, areaForSpecialty, studyAreaLabel } from '../data/studyAreas';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
  counts?: Record<string, number>;
}

export function scopeLabel(value: string, corpus: CorpusSnapshot, lang: UILang): string {
  if (value === 'all') return lang === 'eu' ? 'Hitz guztiak' : 'Todas las palabras';
  if (value.startsWith('mix:')) return lang === 'eu' ? 'Hautapen anizkoitza' : 'Selección múltiple';
  const area = studyAreaLabel(value, lang);
  if (area) return area;
  if (value.startsWith('sp:')) {
    const code = value.slice(3);
    const specialty = corpus.specialties.find((sp) => sp.code === code);
    return specialty ? (lang === 'eu' ? specialty.name_eu : specialty.name_es) : code;
  }
  const legacy = BROAD_SPECIALTY_GROUPS.find((group) => group.id === value);
  return legacy ? (lang === 'eu' ? legacy.label_eu : legacy.label_es) : value;
}

/** One default selector across dictionary, play, generator and magazines. */
export function StudyScopeSelect({ lang, corpus, value, onChange, compact = false, counts }: Props) {
  const id = useId();
  const eu = lang === 'eu';
  const parent = value.startsWith('sp:') ? areaForSpecialty(value.slice(3))?.id : value;
  const details = useMemo(() => corpus.specialties
    .filter((sp) => sp.active !== false && areaForSpecialty(sp.code)?.id === parent)
    .sort((a, b) => {
      const root = a.code.split('.')[0].localeCompare(b.code.split('.')[0]);
      const depth = a.code.split('.').length - b.code.split('.').length;
      return root || depth || (eu ? a.name_eu : a.name_es).localeCompare(eu ? b.name_eu : b.name_es, lang);
    }), [corpus.specialties, parent, eu, lang]);
  const availableArea = STUDY_AREAS.some((area) => area.id === parent);
  const selected = availableArea ? parent! : value === 'all' ? 'all' : value;
  return (
    <div className={compact ? 'flex flex-wrap gap-1.5 items-center min-w-0 max-w-full' : 'space-y-2 min-w-0'}>
      <div className="min-w-0">
        <label htmlFor={id} className={compact ? 'sr-only' : 'block text-xs font-bold mb-1'}>{eu ? 'Ikasketa-arloa' : 'Ámbito de estudio'}</label>
        <select id={id} value={selected} onChange={(event) => onChange(event.target.value)}
          className={'studio-input w-full px-3 py-2 text-xs font-semibold ' + (compact ? 'max-w-[250px]' : '')}>
          <option value="all">{scopeLabel('all', corpus, lang)}</option>
          {!availableArea && value !== 'all' && <option value={value}>{scopeLabel(value, corpus, lang)}</option>}
          {STUDY_AREAS.map((area) => <option key={area.id} value={area.id}>
            {eu ? area.label_eu : area.label_es}{counts ? ' (' + (counts[area.id] ?? 0) + ')' : ''}
          </option>)}
        </select>
      </div>
      {availableArea && details.length > 1 && (
        <details key={parent} open={value.startsWith('sp:') ? true : undefined} className={compact ? 'text-xs min-w-0 max-w-full' : 'text-xs border-l-2 border-[#E2D9C8] pl-3'}>
          <summary className="cursor-pointer font-semibold text-[#52626D] py-2 break-words">{value.startsWith('sp:') ? scopeLabel(value, corpus, lang) : eu ? 'Zehaztu espezialitatea' : 'Afinar especialidad'}</summary>
          <label htmlFor={id + '-detail'} className="sr-only">{eu ? 'Espezialitatea' : 'Especialidad concreta'}</label>
          <select id={id + '-detail'} value={value.startsWith('sp:') ? value : parent} onChange={(event) => onChange(event.target.value)}
            className="studio-input w-full mt-2 px-2 py-2 text-xs">
            <option value={parent}>{eu ? 'Arlo osoa' : 'Todo el ámbito'}</option>
            {details.map((sp) => <option key={sp.code} value={'sp:' + sp.code}>
              {sp.parent_code ? '— ' : ''}{eu ? sp.name_eu : sp.name_es}
            </option>)}
          </select>
        </details>
      )}
    </div>
  );
}
