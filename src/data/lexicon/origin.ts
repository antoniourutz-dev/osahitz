import type {CorpusSnapshot} from '../../types/osasun';

// Raw snapshots remain unchanged in IndexedDB and for pre-release challenge links.
export const releaseOrigin=new WeakMap<CorpusSnapshot,CorpusSnapshot>();
export const studyOptions=(corpus:CorpusSnapshot)=>({
  allowProvisionalSpecialties:releaseOrigin.has(corpus),
  study:releaseOrigin.has(corpus)
});

// Retain the exact pre-review deck for the current daily series, including
// snapshots with a freshly fetched daily row and the same entries.
export const beforeReview=new WeakMap<CorpusSnapshot['entries'],CorpusSnapshot>();
export const hasReview=(corpus:CorpusSnapshot)=>beforeReview.has(corpus.entries);
export function dailyCorpus(corpus:CorpusSnapshot):CorpusSnapshot{
  const previous=beforeReview.get(corpus.entries);
  return previous?{...previous,dailyWordle:corpus.dailyWordle}:corpus;
}

export const educationDecks=new WeakSet<CorpusSnapshot['entries']>();
export const clinicDecks=new WeakSet<CorpusSnapshot['entries']>();
