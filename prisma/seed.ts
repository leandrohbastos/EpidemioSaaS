import prisma from '../src/lib/db';
import * as bcrypt from 'bcryptjs';
import { defaultFormConfig } from '../src/lib/defaultFormConfig';
import { defaultQuizConfig } from '../src/lib/defaultQuizConfig';

async function main() {
  console.log('Iniciando o semeador de banco de dados...');

  // 1. Limpar banco de dados existente para evitar duplicados
  await prisma.auditLog.deleteMany({});
  await prisma.adminUser.deleteMany({});
  await prisma.funnelEvent.deleteMany({});
  await prisma.triageResult.deleteMany({});
  await prisma.userResponse.deleteMany({});
  await prisma.responseSession.deleteMany({});
  await prisma.formWorkspace.deleteMany({});
  await prisma.qrSource.deleteMany({});
  await prisma.healthUnit.deleteMany({});
  await prisma.municipality.deleteMany({});


  // 3. Criar Município de Arari
  const arari = await prisma.municipality.create({
    data: {
      nome: 'Arari',
      uf: 'MA',
      slug: 'arari',
      corPrincipal: '#2E7D5B',
      corSecundaria: '#D98E6A',
      ativo: true,
      configFormulario: defaultFormConfig,
    },
  });

  console.log('Município Arari criado.');

  // Criar Workspaces modelo para Arari
  await prisma.formWorkspace.createMany({
    data: [
      {
        municipalityId: arari.id,
        nome: 'Triagem Hanseníase',
        slug: 'triagem',
        tipo: 'formulario',
        configFormulario: defaultFormConfig,
        configRegras: defaultFormConfig.rules || [],
      },
      {
        municipalityId: arari.id,
        nome: 'Quiz Educativo',
        slug: 'quiz-educativo',
        tipo: 'quiz',
        configFormulario: defaultQuizConfig,
        configRegras: [],
      },
    ],
  });

  console.log('Workspaces modelo criados (Triagem + Quiz).');

  // 4. Criar Unidades de Saúde de Arari (Mock)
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
      },
    ],
  });

  console.log('Unidades de Saúde criadas.');

  // 5. Criar Origens de QR Code
  await prisma.qrSource.createMany({
    data: [
      { municipalityId: arari.id, codigo: 'escola_01', descricao: 'Escola Municipal 1' },
      { municipalityId: arari.id, codigo: 'ubs_centro', descricao: 'Cartaz UBS Centro' },
      { municipalityId: arari.id, codigo: 'acs_joao', descricao: 'Ficha ACS João' },
    ],
  });

  console.log('Origens de QR Code criadas.');

  // 6. Criar Usuários Administradores Iniciais com Senhas Seguras
  const initialPassword = process.env.INITIAL_ADMIN_PASSWORD || (await import('crypto')).randomBytes(8).toString('hex') + '@A1';
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(initialPassword, salt);

  await prisma.adminUser.createMany({
    data: [
      {
        nome: 'Super Administrador',
        email: 'superadmin@epidemiosaas.com.br',
        passwordHash: passwordHash,
        papel: 'superadmin',
        nivelAcesso: 3,
        municipalityId: null,
      },
      {
        nome: 'Gestor Municipal Arari',
        email: 'gestor@arari.ma.gov.br',
        passwordHash: passwordHash,
        papel: 'gestor',
        nivelAcesso: 3,
        municipalityId: arari.id,
      },
    ],
  });

  console.log('✅ Usuários administradores criados com sucesso:');
  console.log('  - SuperAdmin: superadmin@epidemiosaas.com.br');
  console.log('  - Gestor Arari: gestor@arari.ma.gov.br');
  console.log('  - Senha Inicial Gerada:', initialPassword);
  console.log('  ⚠️ AVISO DE SEGURANÇA: Altere esta senha imediatamente após o primeiro login!');

  console.log('Seed do banco de dados concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
