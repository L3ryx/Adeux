import type { Message } from './firestore';

export interface SubScores {
  respect: number;
  empathy: number;
  honesty: number;
  limits: number;
  positivity: number;
}

export interface RedFlag {
  type: string;
  severity: 'low' | 'medium' | 'high';
  context: string;
}

export interface AnalysisResult {
  score: number;
  subScores: SubScores;
  redFlags: RedFlag[];
  greenFlags: string[];
  summary: string;
}

export interface ConflictAdvice {
  summary: string;
  advice: string[];
  tensionLevel: 'faible' | 'modéré' | 'élevé' | 'critique';
}

// ─── Pattern dictionaries ─────────────────────────────────────────────────────

const INSULTS = /\b(idiot|imbécile|stupide|crétin|nul(?:le)?|débile|abruti|con(?:nard|ne)?|salope|fdp|va te faire|imbécile|mongol|dégueulasse)\b/gi;
const BLAME = /\b(c'est (?:de )?ta faute|tu fais jamais|tu fous rien|t'es (?:nul|nulle)|tu sers à rien|encore toi)\b/gi;
const GENERALIZATION = /\b(toujours|jamais|tout le temps|à chaque fois|comme d'habitude|encore une fois)\b/gi;
const CONTROL = /\b(t'as pas le droit|tu devrais pas|tu n'as pas à|je t'interdis|tu dois|tu ferais mieux)\b/gi;
const THREATS = /\b(sinon tu (?:verras|vas|as)|je te préviens|gare à toi|tu l'auras voulu|tu vas (?:le )?regretter)\b/gi;
const DISMISSAL = /\b(je m'en fous|laisse-moi|fous-moi la paix|c'est pas mon problème|bof|whatever)\b/gi;

const GRATITUDE = /\b(merci|je t'apprécie|je suis reconnaissant|ça compte pour moi)\b/gi;
const LOVE = /\b(je t'aime|je t'adore|tu me manques|je pense à toi|tu comptes pour moi)\b/gi;
const EMPATHY = /\b(je comprends|je vois ce que tu veux dire|tu as raison|c'est difficile|je suis là pour toi)\b/gi;
const APOLOGY = /\b(désolé(?:e)?|pardon|excuse-moi|j'aurais dû|je regrette|c'était pas bien de ma part)\b/gi;
const SUPPORT = /\b(je suis là|tu n'es pas seul(?:e)?|compte sur moi|je te soutiens|on va y arriver)\b/gi;
const POSITIVITY = /\b(super|génial|parfait|excellent|bravo|bien joué|c'est bien|j'aime|c'est top)\b/gi;

function countMatches(text: string, pattern: RegExp): number {
  const matches = text.match(new RegExp(pattern.source, pattern.flags));
  return matches ? matches.length : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// ─── Main analysis ────────────────────────────────────────────────────────────

export function analyzeConversation(messages: Message[], currentUserId: string): AnalysisResult {
  if (messages.length === 0) {
    return {
      score: 50,
      subScores: { respect: 50, empathy: 50, honesty: 50, limits: 50, positivity: 50 },
      redFlags: [],
      greenFlags: [],
      summary: 'Pas encore assez de messages pour analyser votre communication.',
    };
  }

  const allText = messages.map((m) => m.content).join(' ');
  const myMessages = messages.filter((m) => m.sender_id === currentUserId);
  const partnerMessages = messages.filter((m) => m.sender_id !== currentUserId);

  const myText = myMessages.map((m) => m.content).join(' ');
  const partnerText = partnerMessages.map((m) => m.content).join(' ');

  // Count patterns
  const insults = countMatches(allText, INSULTS);
  const blame = countMatches(allText, BLAME);
  const generalization = countMatches(allText, GENERALIZATION);
  const control = countMatches(allText, CONTROL);
  const threats = countMatches(allText, THREATS);
  const dismissal = countMatches(allText, DISMISSAL);

  const gratitude = countMatches(allText, GRATITUDE);
  const love = countMatches(allText, LOVE);
  const empathy = countMatches(allText, EMPATHY);
  const apology = countMatches(allText, APOLOGY);
  const support = countMatches(allText, SUPPORT);
  const positivity = countMatches(allText, POSITIVITY);

  const msgCount = messages.length;
  const positiveTotal = gratitude + love + empathy + apology + support + positivity;
  const negativeTotal = insults + blame + generalization + control + threats + dismissal;

  // Sub-scores (0–100)
  const respectScore = clamp(100 - insults * 20 - blame * 15 - control * 10, 0, 100);
  const empathyScore = clamp(20 + empathy * 15 + apology * 12 + support * 10, 0, 100);
  const honestyScore = clamp(70 - dismissal * 15 - threats * 20, 20, 100);
  const limitsScore = clamp(100 - control * 20 - threats * 25, 0, 100);
  const positivityScore = clamp(20 + (gratitude + love + positivity) * 10, 0, 100);

  const score = Math.round(
    (respectScore * 0.25 + empathyScore * 0.25 + honestyScore * 0.15 + limitsScore * 0.2 + positivityScore * 0.15)
  );

  // Red flags
  const redFlags: RedFlag[] = [];
  if (insults > 0) {
    redFlags.push({
      type: 'Langage irrespectueux',
      severity: insults > 3 ? 'high' : insults > 1 ? 'medium' : 'low',
      context: 'Des insultes ou termes dégradants ont été détectés dans la conversation.',
    });
  }
  if (blame > 1) {
    redFlags.push({
      type: 'Blâme excessif',
      severity: blame > 3 ? 'high' : 'medium',
      context: 'Une tendance à rejeter la faute sur l\'autre personne a été détectée.',
    });
  }
  if (generalization > 2) {
    redFlags.push({
      type: 'Généralisation',
      severity: 'low',
      context: 'Utilisation fréquente de "toujours", "jamais" qui peut escalader les conflits.',
    });
  }
  if (control > 0) {
    redFlags.push({
      type: 'Comportement contrôlant',
      severity: control > 2 ? 'high' : 'medium',
      context: 'Des formulations qui tentent de dicter le comportement de l\'autre ont été détectées.',
    });
  }
  if (threats > 0) {
    redFlags.push({
      type: 'Menaces implicites',
      severity: 'high',
      context: 'Des formulations menaçantes ont été détectées. C\'est un signal sérieux.',
    });
  }
  if (myMessages.length > 0 && partnerMessages.length > 0) {
    const ratio = myMessages.length / partnerMessages.length;
    if (ratio > 4 || ratio < 0.25) {
      redFlags.push({
        type: 'Déséquilibre de communication',
        severity: 'low',
        context: 'Une des deux personnes envoie beaucoup plus de messages que l\'autre.',
      });
    }
  }

  // Green flags
  const greenFlags: string[] = [];
  if (gratitude > 0) greenFlags.push('Expressions de gratitude régulières');
  if (love > 0) greenFlags.push('Démonstrations d\'affection');
  if (empathy > 0) greenFlags.push('Bonne capacité d\'écoute et d\'empathie');
  if (apology > 0) greenFlags.push('Capacité à s\'excuser et reconnaître ses torts');
  if (support > 0) greenFlags.push('Présence et soutien mutuel');
  if (score > 75) greenFlags.push('Communication globalement saine et respectueuse');

  // Summary
  let summary: string;
  if (score >= 80) {
    summary = `Votre communication est excellente ! Vous faites preuve d'un grand respect mutuel et d'une belle empathie. Continuez à entretenir cet espace de dialogue sain et bienveillant.`;
  } else if (score >= 60) {
    summary = `Votre relation montre des bases solides. Quelques points d'amélioration existent, notamment sur ${redFlags.length > 0 ? redFlags[0].type.toLowerCase() : 'la régularité des échanges positifs'}. Continuez sur cette lancée.`;
  } else if (score >= 40) {
    summary = `La communication présente des axes d'amélioration importants. ${redFlags.length > 0 ? `Des signaux comme "${redFlags[0].type.toLowerCase()}" méritent votre attention.` : 'Un travail sur l\'expression des émotions serait bénéfique.'} Prenez le temps d'en discuter sereinement.`;
  } else {
    summary = `Des signaux préoccupants ont été détectés dans votre communication. ${threats > 0 ? 'La présence de menaces est particulièrement sérieuse.' : insults > 0 ? 'Le langage utilisé peut être blessant.' : 'Le déséquilibre de communication crée de la tension.'} Il serait bénéfique d'aborder ces problèmes ensemble ou avec l'aide d'un professionnel.`;
  }

  return {
    score,
    subScores: {
      respect: respectScore,
      empathy: empathyScore,
      honesty: honestyScore,
      limits: limitsScore,
      positivity: positivityScore,
    },
    redFlags,
    greenFlags,
    summary,
  };
}

export function analyzeConflict(messages: Message[], currentUserId: string): ConflictAdvice {
  const recent = messages.slice(0, 30);
  const allText = recent.map((m) => m.content).join(' ');

  const insults = countMatches(allText, INSULTS);
  const threats = countMatches(allText, THREATS);
  const blame = countMatches(allText, BLAME);
  const generalization = countMatches(allText, GENERALIZATION);
  const negativity = insults + threats + blame + generalization;

  let tensionLevel: ConflictAdvice['tensionLevel'];
  if (threats > 0 || insults > 3) tensionLevel = 'critique';
  else if (negativity > 4) tensionLevel = 'élevé';
  else if (negativity > 2) tensionLevel = 'modéré';
  else tensionLevel = 'faible';

  const advice: string[] = [
    'Prenez une pause de 20 minutes avant de répondre si vous êtes en colère.',
    'Utilisez des formulations en "Je ressens..." plutôt que "Tu fais toujours...".',
    'Demandez à votre partenaire de reformuler ce qu\'il/elle a voulu dire pour s\'assurer de bien se comprendre.',
  ];

  if (insults > 0) {
    advice.push('Évitez les insultes même si la discussion est tendue. Elles laissent des traces durables.');
  }
  if (generalization > 1) {
    advice.push('Remplacez "toujours" et "jamais" par des situations spécifiques pour éviter les escalades.');
  }
  if (blame > 1) {
    advice.push('Essayez de parler de vos besoins plutôt que de chercher un coupable.');
  }
  if (threats > 0) {
    advice.push('Les menaces, même implicites, brisent la confiance. Exprimez plutôt vos craintes réelles.');
  }

  const summaries: Record<ConflictAdvice['tensionLevel'], string> = {
    faible: 'La tension est légère. Une conversation calme peut facilement résoudre la situation.',
    modéré: 'Il y a des tensions dans votre échange. Prenez le temps de vous écouter mutuellement.',
    élevé: 'La discussion est assez tendue. Un moment de calme avant de continuer serait bénéfique.',
    critique: 'Le niveau de tension est critique. Il est fortement conseillé de faire une pause et, si possible, d\'aborder le sujet en personne ou avec l\'aide d\'un professionnel.',
  };

  return { tensionLevel, summary: summaries[tensionLevel], advice };
}
