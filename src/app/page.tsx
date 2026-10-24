import type { Metadata } from 'next';
import LandingPage from '@/components/LandingPage';

export const metadata: Metadata = {
  title: 'EpidemioSaaS — Tecnologia de Triagem Preventiva e Vigilância em Saúde',
  description: 'Plataforma tecnológica independente desenvolvida para apoiar ações de saúde e triagem precoce de patologias negligenciadas e endêmicas (Hanseníase, Dengue, Tuberculose) através de autoavaliação guiada no celular e direcionamento para unidades locais.',
  keywords: [
    'EpidemioSaaS',
    'Vigilância em Saúde',
    'Saúde Digital',
    'Triagem Preventiva',
    'Hanseníase',
    'Dengue',
    'Tuberculose',
    'Autoexame',
    'HealthTech'
  ],
  openGraph: {
    title: 'EpidemioSaaS — Tecnologia de Triagem Preventiva e Vigilância em Saúde',
    description: 'Autoavaliação guiada, motor de decisão clínica e direcionamento territorial.',
    type: 'website',
  }
};

export default function RootHomePage() {
  return <LandingPage />;
}
