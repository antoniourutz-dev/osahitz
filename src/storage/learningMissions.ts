import type { GameType } from '../types/osasun';
import type { PlayerProgress } from './playerProgress';
import type { DiscoveredWordRecord } from './discoveredWords';
import type { SpacedReviewSummary } from './spacedRepetition';
import { getTodayIsoDate } from './playerProgress';
import { evaluateSpecialtyCollections } from './weeklyGoals';

export type MissionAction =
  | { kind: 'daily' }
  | { kind: 'game'; gameType: GameType; scopeGroupId?: string }
  | { kind: 'visual'; mode: 'identify' | 'atlas' | 'dictionary' }
  | { kind: 'review' };

export interface LearningMission {
  id: string;
  title_eu: string;
  title_es: string;
  desc_eu: string;
  desc_es: string;
  current: number;
  target: number;
  completed: boolean;
  personalized?: boolean;
  cta_eu: string;
  cta_es: string;
  action: MissionAction;
}

/**
 * Computes optional, achievable learning missions derived strictly from real local
 * learning evidence (completed activities, SRS review state, and discovered terms).
 */
export function evaluateLearningMissions(input: {
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  reviewSummary: SpacedReviewSummary;
  hasConsultations?: boolean;
  todayIso?: string;
}): LearningMission[] {
  const today = input.todayIso || getTodayIsoDate();
  const { progress, discoveredWords, reviewSummary } = input;
  const dailyDone = progress.dailyCompletedDate === today;
  const collections = evaluateSpecialtyCollections(discoveredWords);
  const anatomyWords = collections.find((c) => c.groupId === 'musculoesqueletico')?.count || 0;
  const nursingWords = collections.find((c) => c.groupId === 'cuidados')?.count || 0;
  const kontsultaSolved = progress.solvedByType?.kontsulta || 0;
  const difficultOrDue = Math.max(reviewSummary.dueWords.length, reviewSummary.recurrentWords.length);

  const missions: LearningMission[] = [
    {
      id: 'daily_word',
      title_eu: 'Gaurko osasun-hitza',
      title_es: 'Reto sanitario de hoy',
      desc_eu: 'Osatu eguneko Hitz Ezkutua oroimen aktiboa lantzeko.',
      desc_es: 'Completa la Palabra oculta de hoy para activar tu recuperación léxica.',
      current: dailyDone ? 1 : 0,
      target: 1,
      completed: dailyDone,
      cta_eu: dailyDone ? 'Eginda ✓' : 'Jokatu',
      cta_es: dailyDone ? 'Completada ✓' : 'Jugar',
      action: { kind: 'daily' },
    },
    {
      id: 'anatomy_visual',
      title_eu: 'Anatomia irudien bidez',
      title_es: 'Vocabulario de anatomía',
      desc_eu: 'Landu gihar-hezurretako terminoak Iruditegian edo atlasean.',
      desc_es: 'Explora y practica términos anatómicos en Iruditegia y el atlas.',
      current: Math.min(anatomyWords, 5),
      target: 5,
      completed: anatomyWords >= 5,
      cta_eu: 'Atlasa ireki',
      cta_es: 'Abrir atlas',
      action: { kind: 'visual', mode: 'atlas' },
    },
    {
      id: 'nursing_care',
      title_eu: 'Erizaintza eta zainketak',
      title_es: 'Vocabulario de enfermería y cuidados',
      desc_eu: 'Finkatu zainketa eta prozeduretako 5 hitz gurutzegrama bidez.',
      desc_es: 'Practica 5 términos de cuidados y procedimientos mediante crucigrama.',
      current: Math.min(nursingWords, 5),
      target: 5,
      completed: nursingWords >= 5,
      cta_eu: 'Praktikatu',
      cta_es: 'Practicar',
      action: { kind: 'game', gameType: 'gurutzegrama', scopeGroupId: 'cuidados' },
    },
  ];

  if (input.hasConsultations !== false) {
    missions.push({
      id: 'patient_communication',
      title_eu: 'Pazientearekin komunikazioa',
      title_es: 'Comunicación con pacientes',
      desc_eu: 'Osatu Kontsulta saio bat arreta-egoera errealak lantzeko.',
      desc_es: 'Completa una sesión de Kontsulta para entrenar situaciones comunicativas.',
      current: Math.min(kontsultaSolved, 1),
      target: 1,
      completed: kontsultaSolved >= 1,
      cta_eu: kontsultaSolved >= 1 ? 'Berriz landu' : 'Kontsultara sartu',
      cta_es: kontsultaSolved >= 1 ? 'Practicar otra vez' : 'Abrir Kontsulta',
      action: { kind: 'game', gameType: 'kontsulta' },
    });
  }

  if (difficultOrDue > 0) {
    missions.unshift({
      id: 'reinforce_tricky',
      title_eu: 'Zailtasuna duten hitzak indartu',
      title_es: 'Reforzar términos con dificultad',
      desc_eu: `${difficultOrDue} hitz dituzu errepasatzeko edo sendotzeko prest.`,
      desc_es: `Tienes ${difficultOrDue} término(s) recomendados para consolidar hoy.`,
      current: 0,
      target: 1,
      completed: false,
      personalized: true,
      cta_eu: 'Errepasatu',
      cta_es: 'Repasar ahora',
      action: { kind: 'review' },
    });
  }

  return missions;
}
