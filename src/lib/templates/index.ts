import { defaultFormConfig } from '../defaultFormConfig';
import { defaultQuizConfig } from '../defaultQuizConfig';
import { defaultDengueConfig } from './defaultDengueConfig';
import { defaultTuberculoseConfig } from './defaultTuberculoseConfig';

export interface FormTemplateMeta {
  key: string;
  name: string;
  slug: string;
  patologia: string;
  type: 'formulario' | 'quiz';
  category: 'hanseniase' | 'dengue' | 'tuberculose' | 'educativo';
  description: string;
  badgeColor: string;
  iconName: string;
  config: any;
  defaultRules: any[];
}

export const AVAILABLE_TEMPLATES: Record<string, FormTemplateMeta> = {
  hanseniase: {
    key: 'hanseniase',
    name: 'Triagem Hanseníase (DES-MANCHAR)',
    slug: 'triagem',
    patologia: 'hanseniase',
    type: 'formulario',
    category: 'hanseniase',
    description: 'Protocolo clínico oficial para detecção precoce de manchas, dormência e perda de sensibilidade.',
    badgeColor: '#2E7D5B',
    iconName: 'Activity',
    config: defaultFormConfig,
    defaultRules: defaultFormConfig.rules || [],
  },
  dengue: {
    key: 'dengue',
    name: 'Triagem Dengue & Arboviroses',
    slug: 'dengue',
    patologia: 'dengue',
    type: 'formulario',
    category: 'dengue',
    description: 'Classificação de risco (Grupos A, B, C, D), sinais de alarme e foco de transmissão no bairro.',
    badgeColor: '#C0392B',
    iconName: 'AlertCircle',
    config: defaultDengueConfig,
    defaultRules: defaultDengueConfig.rules || [],
  },
  tuberculose: {
    key: 'tuberculose',
    name: 'Triagem Tuberculose (Respiratório)',
    slug: 'tuberculose',
    patologia: 'tuberculose',
    type: 'formulario',
    category: 'tuberculose',
    description: 'Busca ativa de Sintomáticos Respiratórios (tosse >= 3 semanas, hemoptise e contatos domiciliares).',
    badgeColor: '#2980B9',
    iconName: 'Shield',
    config: defaultTuberculoseConfig,
    defaultRules: defaultTuberculoseConfig.rules || [],
  },
  quiz: {
    key: 'quiz',
    name: 'Quiz Educativo & Mitos e Verdades',
    slug: 'quiz-educativo',
    patologia: 'educativo',
    type: 'quiz',
    category: 'educativo',
    description: 'Jogo interativo com 5 perguntas e explicações didáticas para escolas e salas de espera de UBS.',
    badgeColor: '#D98E6A',
    iconName: 'HelpCircle',
    config: defaultQuizConfig,
    defaultRules: [],
  },
};

export function getTemplateByKey(key: string): FormTemplateMeta | null {
  return AVAILABLE_TEMPLATES[key] || null;
}
