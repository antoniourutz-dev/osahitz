import type {CorpusSnapshot} from '../../types/osasun';

// Raw snapshots remain unchanged in IndexedDB and for pre-release challenge links.
export const releaseOrigin=new WeakMap<CorpusSnapshot,CorpusSnapshot>();
export const studyOptions=(corpus:CorpusSnapshot)=>({
  allowProvisionalSpecialties:releaseOrigin.has(corpus),
  study:releaseOrigin.has(corpus)
});
