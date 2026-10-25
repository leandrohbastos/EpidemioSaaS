import prisma from '../src/lib/db';
import * as bcrypt from 'bcryptjs';
import { AVAILABLE_TEMPLATES } from '../src/lib/templates';
import { defaultFormConfig } from '../src/lib/defaultFormConfig';
import { defaultQuizConfig } from '../src/lib/defaultQuizConfig';

async function main() {
  console.log('🌱 [Seed] Iniciando sincronização do banco de dados...');

  // 1. Garantir que o Município de Arari existe (Upsert)
  const arari = await prisma.municipality.upsert({
    where: { slug: 'arari' },
    update: {
      ativo: true,
      motorVersao: 'shadow',
      configFormulario: defaultFormConfig,
    },
    create: {
      nome: 'Arari',
      uf: 'MA',
      slug: 'arari',
      corPrincipal: '#2E7D5B',
      corSecundaria: '#D98E6A',
      ativo: true,
      motorVersao: 'shadow',
      configFormulario: defaultFormConfig,
    },
  });

  console.log('✅ Município Arari sincronizado em modo shadow (Motor v2).');

  // 2. Garantir Workspaces modelo para Arari (Todos os 4 modelos oficiais)
  for (const template of Object.values(AVAILABLE_TEMPLATES)) {
    await prisma.formWorkspace.upsert({
      where: {
        municipalityId_slug: {
          municipalityId: arari.id,
          slug: template.slug,
        },
      },
      update: {
        nome: template.name,
        tipo: template.type,
        patologia: template.patologia || (template.type === 'quiz' ? 'educativo' : 'hanseniase'),
        motorVersao: (template.patologia === 'hanseniase' ? 'shadow' : 'v1') as 'shadow' | 'v1',
        configFormulario: template.config,
        configRegras: template.defaultRules || [],
        ativo: true,
      },
      create: {
        municipalityId: arari.id,
        nome: template.name,
        slug: template.slug,
        tipo: template.type,
        patologia: template.patologia || (template.type === 'quiz' ? 'educativo' : 'hanseniase'),
        motorVersao: (template.patologia === 'hanseniase' ? 'shadow' : 'v1') as 'shadow' | 'v1',
        versaoQuestionario: '2.0.0',
        versaoCatalogo: '2.0.0',
        configFormulario: template.config,
        configRegras: template.defaultRules || [],
        ativo: true,
      },
    });
  }
  console.log('✅ Workspaces modelo sincronizados para Arari (Hanseníase v2, Dengue, Tuberculose, Quiz).');

  // 3. Garantir Unidades de Saúde de Arari (Com capacidades v2 e fallback)
  const existingUnits = await prisma.healthUnit.count({ where: { municipalityId: arari.id } });
  if (existingUnits === 0) {
    await prisma.healthUnit.createMany({
      data: [
        {
          municipalityId: arari.id,
          nome: 'UBS Centro',
          tipo: 'UBS',
          endereco: 'Rua Getúlio Vargas, 100',
          bairro: 'Centro',
          lat: -3.4564,
          lng: -44.7891,
          horario: 'Seg a Sex, 07:00 às 17:00',
          telefone: '(98) 98765-4321',
          ativo: true,
          ehFallback: false,
          capacidades: ['AVALIACAO_DERMATONEUROLOGICA', 'NOTIFICACAO_SINAN', 'EXAME_CONTATOS'],
        },
        {
          municipalityId: arari.id,
          nome: 'Centro de Saúde de Referência',
          tipo: 'Referência',
          endereco: 'Avenida Beira Rio, 250',
          bairro: 'Cohab',
          lat: -3.4582,
          lng: -44.7874,
          horario: 'Seg a Sex, 07:00 às 19:00',
          telefone: '(98) 98765-4322',
          ativo: true,
          ehFallback: true,
          capacidades: [
            'AVALIACAO_DERMATONEUROLOGICA',
            'CURATIVO',
            'REABILITACAO_FISICA',
            'APOIO_PSICOSSOCIAL',
            'DIAGNOSTICO_DIFERENCIAL',
            'NOTIFICACAO_SINAN',
            'EXAME_CONTATOS',
          ],
        },
        {
          municipalityId: arari.id,
          nome: 'UBS Povoado Cedro',
          tipo: 'Posto',
          endereco: 'Povoado Cedro, s/n',
          bairro: 'Cedro',
          lat: -3.4601,
          lng: -44.7952,
          horario: 'Seg a Sex, 08:00 às 14:00',
          telefone: '(98) 98765-4323',
          ativo: true,
          ehFallback: false,
          capacidades: ['EXAME_CONTATOS'],
        },
      ],
    });
    console.log('✅ Unidades de Saúde criadas com capacidades clínicas e fallback.');
  }

  // 4. Garantir Origens de QR Code
  const existingQrs = await prisma.qrSource.count({ where: { municipalityId: arari.id } });
  if (existingQrs === 0) {
    await prisma.qrSource.createMany({
      data: [
        { municipalityId: arari.id, codigo: 'escola_01', descricao: 'Escola Municipal 1' },
        { municipalityId: arari.id, codigo: 'ubs_centro', descricao: 'Cartaz UBS Centro' },
        { municipalityId: arari.id, codigo: 'acs_joao', descricao: 'Ficha ACS João' },
      ],
    });
    console.log('✅ Origens de QR Code criadas.');
  }

  // 5. Garantir Usuários Administradores Iniciais com Credenciais Válidas (Upsert)
  const superAdminPassword = process.env.INITIAL_ADMIN_PASSWORD || 'Admin@123';
  const gestorPassword = process.env.INITIAL_GESTOR_PASSWORD || process.env.INITIAL_ADMIN_PASSWORD || 'Gestor@123';
  
  const salt = await bcrypt.genSalt(12);
  const superAdminHash = await bcrypt.hash(superAdminPassword, salt);
  const gestorHash = await bcrypt.hash(gestorPassword, salt);

  await prisma.adminUser.upsert({
    where: { email: 'superadmin@epidemiosaas.com.br' },
    update: {
      passwordHash: superAdminHash,
      papel: 'superadmin',
      nivelAcesso: 3,
    },
    create: {
      nome: 'Super Administrador',
      email: 'superadmin@epidemiosaas.com.br',
      passwordHash: superAdminHash,
      papel: 'superadmin',
      nivelAcesso: 3,
      municipalityId: null,
    },
  });

  await prisma.adminUser.upsert({
    where: { email: 'gestor@arari.ma.gov.br' },
    update: {
      passwordHash: gestorHash,
      papel: 'gestor',
      nivelAcesso: 3,
      municipalityId: arari.id,
    },
    create: {
      nome: 'Gestor Municipal Arari',
      email: 'gestor@arari.ma.gov.br',
      passwordHash: gestorHash,
      papel: 'gestor',
      nivelAcesso: 3,
      municipalityId: arari.id,
    },
  });

  console.log('✅ Credenciais de administradores sincronizadas com sucesso:');
  console.log('  - SuperAdmin: superadmin@epidemiosaas.com.br');
  console.log('  - Gestor Arari: gestor@arari.ma.gov.br');
  console.log('🌱 Seed do banco de dados concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
