import type { GameInstance } from '../types/osasun';
import { normalizeAnswer } from '../engines/prng';
import { isSingleItemCorrect } from './boardInteractions';

export interface HintPatch {
  key: string;
  value: string;
  hintLabel: string;
}

/**
 * Pure helper that computes ONE gentle hint for any of the 12 puzzle mechanics
 * without spoiling the entire board.
 */
export function computeHintPatch(
  game: GameInstance,
  currentAnswers: Record<string, string>
): HintPatch | null {
  const b = game.board;

  switch (b.kind) {
    case 'hitz_korapiloak':
    case 'hitz_ezkutua':
      return null; // Only the daily board may offer a definition, never its answer.
    case 'hitz_loturak': {
      for(const [key,value] of Object.entries(game.solutions))if(!isSingleItemCorrect(game,key,currentAnswers[key]||''))return {key,value,hintLabel:b.tiles.find(t=>t.id===value)?.term||''};
      return null;
    }
    case 'kontsulta': {
      for (const [key,value] of Object.entries(game.solutions)) {
        if (!isSingleItemCorrect(game,key,currentAnswers[key]||'')) return {key,value,hintLabel:value};
      }
      return null;
    }
    case 'gurutzegrama': {
      for (const e of b.entries) {
        if (normalizeAnswer(currentAnswers[e.id] || '') !== e.word) {
          return {
            key: e.id,
            value: e.word,
            hintLabel: `${e.number}. ${e.dir === 'H' ? 'H' : 'V'} → ${e.word}`,
          };
        }
      }
      return null;
    }

    case 'hitz_multzoak': {
      const markByGroup = new Map<string, string>();
      b.groups.forEach((g) => markByGroup.set(g.id, g.patternMark));
      for (const tile of b.tiles) {
        const expected = markByGroup.get(tile.groupId) || 'I';
        if ((currentAnswers[tile.code] || '') !== expected) {
          return {
            key: tile.code,
            value: expected,
            hintLabel: `${tile.label} → ${expected}`,
          };
        }
      }
      return null;
    }

    case 'hexahitz': {
      for (const p of b.petals) {
        if (normalizeAnswer(currentAnswers[p.code] || '') !== p.answer) {
          return {
            key: p.code,
            value: p.original,
            hintLabel: `H${p.index} → ${p.original}`,
          };
        }
      }
      return null;
    }

    case 'osasunmetro': {
      for (const st of b.stations.filter((s) => s.isBlank)) {
        if (normalizeAnswer(currentAnswers[st.code] || '') !== normalizeAnswer(st.lemma_eu)) {
          return {
            key: st.code,
            value: st.lemma_eu,
            hintLabel: `${st.lineIds.join('+')} → ${st.lemma_eu}`,
          };
        }
      }
      return null;
    }

    case 'hitzkodea': {
      for (const row of b.rows) {
        if (normalizeAnswer(currentAnswers[row.code] || '') !== row.word) {
          return {
            key: row.code,
            value: row.word,
            hintLabel: `${row.index}. → ${row.word}`,
          };
        }
      }
      if (normalizeAnswer(currentAnswers.TARGET || '') !== b.targetWord) {
        return {
          key: 'TARGET',
          value: b.targetWord,
          hintLabel: `→ ${b.targetWord}`,
        };
      }
      return null;
    }

    case 'hitzsudokua': {
      for (const cell of b.cells.filter((c) => !c.given)) {
        const key = `${cell.r},${cell.c}`;
        if ((currentAnswers[key] || '') !== String(cell.solutionSymbol)) {
          return {
            key,
            value: String(cell.solutionSymbol),
            hintLabel: `(${cell.r + 1},${cell.c + 1}) → [${cell.solutionSymbol}]`,
          };
        }
      }
      return null;
    }

    case 'hitzeraikuntza': {
      for (const expr of b.expressions) {
        if (!isSingleItemCorrect(game, expr.id, currentAnswers[expr.id] || '')) {
          return {
            key: expr.id,
            value: expr.original,
            hintLabel: expr.original,
          };
        }
      }
      return null;
    }

    case 'aditz_zirkuitua': {
      for (const p of b.pairs) {
        if (!isSingleItemCorrect(game, p.id, currentAnswers[p.id] || '')) {
          return {
            key: p.id,
            value: p.verb_eu,
            hintLabel: `${p.complement_eu} → ${p.verb_eu}`,
          };
        }
      }
      return null;
    }

    case 'hitzizarrak': {
      for (const node of b.nodes) {
        if ((currentAnswers[node.id] || '') !== node.clusterId) {
          return {
            key: node.id,
            value: node.clusterId,
            hintLabel: `${node.label}`,
          };
        }
      }
      return null;
    }

    case 'hitzlabirintoa': {
      // Remove erroneous marks before revealing another part of the correct route.
      for (const cell of b.cells.filter((c) => !c.inSolutionPath)) {
        const key = `${cell.r},${cell.c}`;
        if (currentAnswers[key] === '1') {
          return { key, value: '', hintLabel: cell.lemma_eu };
        }
      }
      for (const cell of b.cells.filter((c) => c.inSolutionPath)) {
        const key = `${cell.r},${cell.c}`;
        if (currentAnswers[key] !== '1') {
          return {
            key,
            value: '1',
            hintLabel: cell.lemma_eu,
          };
        }
      }
      return null;
    }

    case 'osasun_roskoa': {
      for (const slot of b.slots) {
        if (!isSingleItemCorrect(game,slot.letter,currentAnswers[slot.letter]||'')) {
          return {
            key: slot.letter,
            value: slot.original,
            hintLabel: `${slot.letter} → ${slot.original}`,
          };
        }
      }
      return null;
    }

    case 'osasun_espedientea': {
      for (const task of b.tasks) {
        if (!isSingleItemCorrect(game, task.id, currentAnswers[task.id] || '')) {
          return {
            key: task.id,
            value: task.answer,
            hintLabel: task.answer,
          };
        }
      }
      return null;
    }
  }
}

export interface ProgressiveHintResult {
  level: 'nudge' | 'letter' | 'reveal';
  position?: number;
  key: string;
  /** Only set when level === 'reveal' */
  value?: string;
  nudge_eu: string;
  nudge_es: string;
  hintLabel: string;
}

function buildMaskedWordNudge(word: string): string {
  const clean = word.trim();
  if (clean.length <= 2) return `${clean[0]?.toUpperCase() || '?'}… (${clean.length})`;
  const chars = Array.from(clean.toUpperCase());
  const revealLast = chars.length >= 6;
  return `${chars
    .map((ch, idx) => {
      if (ch === ' ' || ch === '-') return ch;
      if (idx === 0) return ch;
      if (revealLast && idx === chars.length - 1) return ch;
      return '_';
    })
    .join(' ')} (${chars.filter((c) => c !== ' ' && c !== '-').length})`;
}

/**
 * 2-Level Progressive Hint Engine:
 * - Level 1 ('nudge'): gives a smart non-spoiling clue (first/last letter pattern or family hint)
 *   for the currently focused item (or next unsolved item).
 * - Level 2 ('reveal'): if the player already received a nudge on that item, fills the full answer.
 */
export function computeProgressiveHint(
  game: GameInstance,
  currentAnswers: Record<string, string>,
  nudgedKeys: ReadonlySet<string>,
  preferredKey?: string
): ProgressiveHintResult | null {
  const b = game.board;

  const pickTarget = (): HintPatch | null => {
    if (preferredKey) {
      // Check if preferredKey itself is still unsolved
      if (b.kind === 'gurutzegrama') {
        const e = b.entries.find((x) => x.id === preferredKey);
        if (e && normalizeAnswer(currentAnswers[e.id] || '') !== e.word) {
          return { key: e.id, value: e.word, hintLabel: `${e.number}. ${e.dir} → ${e.word}` };
        }
      } else if (b.kind === 'hexahitz') {
        const p = b.petals.find((x) => x.code === preferredKey);
        if (p && normalizeAnswer(currentAnswers[p.code] || '') !== p.answer) {
          return { key: p.code, value: p.original, hintLabel: `H${p.index} → ${p.original}` };
        }
      } else if (b.kind === 'osasunmetro') {
        const st = b.stations.find((x) => x.isBlank && x.code === preferredKey);
        if (st && normalizeAnswer(currentAnswers[st.code] || '') !== normalizeAnswer(st.lemma_eu)) {
          return { key: st.code, value: st.lemma_eu, hintLabel: `${st.lineIds.join('+')} → ${st.lemma_eu}` };
        }
      } else if (b.kind === 'osasun_roskoa') {
        const sl = b.slots.find((x) => x.letter === preferredKey);
        if (sl && !isSingleItemCorrect(game,sl.letter,currentAnswers[sl.letter]||'')) {
          return { key: sl.letter, value: sl.original, hintLabel: `${sl.letter} → ${sl.original}` };
        }
      } else if (b.kind === 'hitzsudokua') {
        const cell = b.cells.find((x) => !x.given && `${x.r},${x.c}` === preferredKey);
        if (cell && (currentAnswers[preferredKey] || '') !== String(cell.solutionSymbol)) {
          return {
            key: preferredKey,
            value: String(cell.solutionSymbol),
            hintLabel: `(${cell.r + 1},${cell.c + 1}) → [${cell.solutionSymbol}]`,
          };
        }
      }
    }
    return computeHintPatch(game, currentAnswers);
  };

  const target = pickTarget();
  if (!target) return null;

  // Crosswords add a single-cell intermediate hint. Preserve existing letters
  // and synchronize crossings through the board's normal answer writer.
  if (b.kind === 'gurutzegrama' && nudgedKeys.has(target.key) && !nudgedKeys.has(target.key+'::letter')) {
    const entry=b.entries.find(e=>e.id===target.key);
    if(entry){
      const position=[...entry.word].findIndex((ch,i)=>ch!==(currentAnswers[entry.id]||'')[i]);
      if(position>=0)return {level:'letter',key:entry.id,position,value:entry.word[position],hintLabel:entry.word[position],nudge_eu:'Letra bat jarri da '+(position+1)+'. laukian. Hurrengo laguntzak hitz osoa erakutsiko du.',nudge_es:'Letra colocada en la casilla '+(position+1)+'. La siguiente ayuda revelará la palabra completa.'};
    }
  }
  // Final stage: apply full solution patch cleanly
  if (nudgedKeys.has(target.key)) {
    return {
      level: 'reveal',
      key: target.key,
      value: target.value,
      hintLabel: target.hintLabel,
      nudge_eu: `Pista osoa jarrita: ${target.hintLabel}`,
      nudge_es: `Solución aplicada: ${target.hintLabel}`,
    };
  }

  if (b.kind==='hitz_loturak') {
    const first=target.hintLabel.slice(0,1).toUpperCase();
    return {level:'nudge',key:target.key,hintLabel:first,nudge_eu:'Hitzaren lehen letra: '+first,nudge_es:'Primera letra del término: '+first};
  }
  // Stage 1: Gentle non-spoiling nudge tailored to each mechanic
  if (b.kind === 'hitz_multzoak') {
    const tile = b.tiles.find((t) => t.code === target.key);
    const grp = tile ? b.groups.find((g) => g.id === tile.groupId) : undefined;
    if (tile && grp) {
      return {
        level: 'nudge',
        key: target.key,
        hintLabel: `${tile.label}`,
        nudge_eu: `Bultzadatxoa: «${tile.label}» talde honetakoa da → ${grp.title_eu}. Sakatu berriro kokatzeko.`,
        nudge_es: `Pista suave: «${tile.label}» pertenece a la familia «${grp.title_es}». Pulsa otra vez para resolverla.`,
      };
    }
  }

  if (b.kind === 'hitzsudokua') {
    const cell = b.cells.find((c) => `${c.r},${c.c}` === target.key);
    if (cell) {
      return {
        level: 'nudge',
        key: target.key,
        hintLabel: `(${cell.r + 1},${cell.c + 1})`,
        nudge_eu: `Begiratu ${cell.r + 1}. errenkadari, ${cell.c + 1}. zutabeari eta 2×2 blokeari: kontzeptu bakoitza behin bakarrik ager daiteke. Sakatu berriro erantzuna jartzeko.`,
        nudge_es: `Revisa la fila ${cell.r + 1}, la columna ${cell.c + 1} y el bloque 2×2: cada concepto puede aparecer una sola vez. Pulsa otra vez para colocar la respuesta.`,
      };
    }
  }

  if (b.kind === 'hitzizarrak') {
    const node = b.nodes.find((n) => n.id === target.key);
    const cl = b.clusters.find((c) => c.id === target.value);
    if (node && cl) {
      return {
        level: 'nudge',
        key: target.key,
        hintLabel: node.label,
        nudge_eu: `Bultzadatxoa: «${node.label}» konstelazio honetakoa da → ${cl.title_eu}.`,
        nudge_es: `Pista suave: la estrella «${node.label}» va en «${cl.title_es}». Pulsa otra vez para unirla.`,
      };
    }
  }

  if (b.kind === 'hitzlabirintoa') {
    const removing = target.value === '';
    return {
      level: 'nudge',
      key: target.key,
      hintLabel: target.hintLabel,
      nudge_eu: removing
        ? `«${target.hintLabel}» ez dago bide zuzenean. Sakatu berriro marka kentzeko.`
        : `Bide zuzena «${target.hintLabel}» laukitik pasatzen da. Sakatu berriro markatzeko.`,
      nudge_es: removing
        ? `«${target.hintLabel}» no pertenece al recorrido correcto. Pulsa otra vez para quitar la marca.`
        : `El camino correcto pasa por «${target.hintLabel}». Pulsa otra vez para marcarla.`,
    };
  }

  const pattern = buildMaskedWordNudge(target.value);
  if (b.kind === 'gurutzegrama') return {level:'nudge',key:target.key,hintLabel:pattern,nudge_eu:'Hitza: '+pattern+' · Hurrengo laguntzak letra bat jarriko du.',nudge_es:'Palabra: '+pattern+' · La siguiente ayuda colocará una letra.'};
  return {
    level: 'nudge',
    key: target.key,
    hintLabel: pattern,
    nudge_eu: `Bultzadatxoa: ${pattern} · Sakatu «Hitza erakutsi» soluzio osoa ikusteko.`,
    nudge_es: `Pista suave: ${pattern} · Pulsa «Revelar palabra» si quieres ver la solución entera.`,
  };
}

/**
 * Lightweight, zero-dependency Web Audio synthesizer for pleasant tactile game sounds.
 */
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playTapSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(540, 55, 'sine', 0.045);
}

export function playHintSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 90, 'triangle', 0.06, 0);
  playTone(783.99, 130, 'triangle', 0.06, 0.07);
}

export function playCorrectSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 110, 'triangle', 0.07, 0);
  playTone(659.25, 150, 'triangle', 0.07, 0.07);
}

export function playWrongSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(293.66, 130, 'sine', 0.06, 0);
  playTone(246.94, 170, 'sine', 0.055, 0.09);
}

export function playVictoryFanfare(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 220, 'triangle', 0.08, idx * 0.085);
  });
}

const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function playComboSound(enabled: boolean, combo: number): void {
  if (!enabled) return;
  const idx = Math.min(PENTATONIC_SCALE.length - 1, Math.max(0, combo - 1));
  const freq = PENTATONIC_SCALE[idx];
  playTone(freq, 120, 'triangle', 0.075, 0);
  playTone(freq * 1.25, 140, 'sine', 0.055, 0.055);
}

export function playLockGroupSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 130, 'triangle', 0.07, 0);
  playTone(659.25, 150, 'triangle', 0.07, 0.06);
  playTone(783.99, 210, 'triangle', 0.075, 0.12);
}

export function playTickSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 35, 'sine', 0.03, 0);
}

