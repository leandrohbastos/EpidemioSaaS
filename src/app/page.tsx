import type { Metadata } from 'next';
import LandingPage from '@/components/LandingPage';

export const metadata: Metadata = {
  title: 'EpidemioSaaS — Plataforma de Vigilância Epidemiológica e Triagem Inteligente para Municípios',
  description: 'Tecnologia GovTech & HealthTech para Secretarias Municipais de Saúde. Autoexames guiados no celular, detecção precoce de Hanseníase, Dengue e Tuberculose, motor clínico de risco e encaminhamento imediato à UBS do SUS mais próxima.',
  keywords: [
    'EpidemioSaaS',
    'Vigilância Epidemiológica',
    'Saúde Pública',
    'SUS',
    'Secretaria Municipal de Saúde',
    'Hanseníase',
    'Dengue',
    'Tuberculose',
    'DES-MANCHAR',
    'Autoexame',
    'GovTech',
    'HealthTech'
  ],
  openGraph: {
    title: 'EpidemioSaaS — Vigilância Epidemiológica Inteligente para Municípios',
    description: 'Autoexames guiados, triagem em 4 camadas e busca ativa de casos no SUS.',
    type: 'website',
  }
};

export default function RootHomePage() {
  return <LandingPage />;
}
