# 🔧 EpidemioSaaS / DES-MANCHAR — Plano de Implementação do Motor de Triagem v2

> **O que este documento é:** a especificação de engenharia para substituir o motor de triagem atual (escore ponderado + 4 classificações) pelo **Motor v2** (regras hierárquicas em 4 camadas + prioridade assistencial + necessidades de cuidado + roteamento municipal), **dentro da plataforma EpidemioSaaS já existente**, sem quebrar multi-tenant, LGPD, Flow Builder, multi-patologia nem o build Docker.
>
> **Para quem:** desenvolvedores que vão escrever o código, e o coordenador médico que precisa entender o que está sendo pedido e em que ordem.
>
> **STATUS DA IMPLEMENTAÇÃO (OUTUBRO/2026):**  
> ✅ **Fases 0 a 14 Concluídas com Sucesso!** O Motor v2 passou pelo ciclo de implantação com dual-run / shadow mode e foi **OFICIALMENTE PROMOVIDO** para produção (`v2`) como o motor padrão para Hanseníase em todos os municípios.
>
> **Escopo desta entrega: hanseníase, exclusivamente.** Os workspaces de dengue, tuberculose e quiz permanecem no motor v1, sem nenhuma alteração. O v2 é construído sem nada hard-coded para hanseníase, de modo que uma patologia futura seja um catálogo novo e não um refactor — mas **nenhum catálogo de outra patologia deve ser escrito agora**. A [seção 19](#19-pontos-de-extensão-preparados-não-implementar-agora) lista o que fica pronto e o custo disso hoje, que é zero.

---

## Índice

1. [Resumo da mudança](#1-resumo-da-mudança)
2. [O que preservar obrigatoriamente](#2-o-que-preservar-obrigatoriamente)
3. [Mapa de impacto por arquivo](#3-mapa-de-impacto-por-arquivo)
4. [Fase 0 — Guard-rails e feature flag](#fase-0--guard-rails-e-feature-flag)
5. [Fase 1 — Banco de dados](#fase-1--banco-de-dados-prisma)
6. [Fase 2 — Contratos TypeScript do motor](#fase-2--contratos-typescript-do-motor)
7. [Fase 3 — Extensão segura do RuleEngine (AST)](#fase-3--extensão-segura-do-ruleengine-ast)
8. [Fase 4 — Catálogo de regras versionado](#fase-4--catálogo-de-regras-versionado)
9. [Fase 5 — Necessidades e roteamento municipal](#fase-5--necessidades-e-roteamento-municipal)
10. [Fase 6 — Migração do questionário (configFormulario)](#fase-6--migração-do-questionário-configformulario)
11. [Fase 7 — Flow Builder: novos campos nos nós](#fase-7--flow-builder-novos-campos-nos-nós)
12. [Fase 8 — Refatoração de /api/submit](#fase-8--refatoração-de-apisubmit)
13. [Fase 9 — App do cidadão: 3 perfis](#fase-9--app-do-cidadão-3-perfis)
14. [Fase 10 — Painel municipal](#fase-10--painel-municipal)
15. [Fase 11 — WhatsApp assíncrono](#fase-11--whatsapp-assíncrono)
16. [Fase 12 — LGPD, Lei 14.289/2022 e auditoria](#fase-12--lgpd-lei-142892022-e-auditoria)
17. [Fase 13 — Testes](#fase-13--testes)
18. [Fase 14 — Rollout e rollback](#fase-14--rollout-e-rollback)
19. [Pontos de extensão preparados (não implementar agora)](#19-pontos-de-extensão-preparados-não-implementar-agora)
20. [Checklist de aceite](#20-checklist-de-aceite)
21. [O que NÃO fazer](#21-o-que-não-fazer)

---

## 1. Resumo da mudança

### 1.1 O que muda clinicamente

| Hoje (v1) | Motor v2 |
| --- | --- |
| Um escore único soma tudo: sinal cardinal, ferida, contato, sofrimento emocional | **Prioridade clínica** e **necessidade assistencial** são campos separados |
| Pesos `+8/+7/+6/+5/+4/+3/+2` | Escala **ordinal 0/1/2/3**, usada só na faixa intermediária |
| Faixas `<3 / 3-5 / 6-8 / ≥9` decidem a classificação | **Regras de Camada 1 decidem**; escore só atua quando nenhuma regra disparou |
| 4 perfis (inclui APRENDER) | **3 perfis assistenciais**; o hub educativo continua existindo, mas como trilha própria na tela inicial |
| `INFORMATIVO / ATENCAO / PROCURAR_UBS / PRIORIDADE_AVALIACAO` | `NIVEL_0 / NIVEL_1 / NIVEL_2 / NIVEL_3`, orientados a ação e prazo |
| `alertas[]` misturava risco e necessidade | `necessidades[]` (8 tags assistenciais) + `motivo` (frase de relato) |
| `unidadeIndicada` resolvida só por distância | `servicoTipo` resolvido pela necessidade, depois unidade por distância, **com fallback explícito e auditável** |
| Ferida crônica = +6 de suspeição | Ferida = tag `CURATIVO`; só vira prioridade se o local for dormente |
| Sofrimento emocional = +4 | Tag `APOIO_PSICOSSOCIAL` com **peso zero** na prioridade |
| Contato assintomático podia sair `INFORMATIVO` | Contato relevante **nunca** sai abaixo do Nível 1, sempre com `AVALIACAO_CONTATO` |

### 1.2 Por que a mudança é segura (e não apenas diferente)

O motor v2 é **estritamente mais conservador** que o v1 em todos os ramos clínicos: toda condição que hoje eleva a classificação continua elevando, e várias que hoje podiam passar despercebidas (contato assintomático nunca examinado, "não sei" em item crítico, ferida em local dormente, piora neural em ex-paciente) passam a ter regra própria. O risco de regressão é de **falso positivo a mais**, não de falso negativo — e é isso que o modo sombra vai medir.

### 1.3 Arquitetura alvo do motor

```mermaid
flowchart TD
    IN[Payload de /api/submit<br/>respostas + perfil + localização] --> NORM[Normalizador<br/>respostas → fatos tipados]
    NORM --> C1{Camada 1<br/>Regras de alta prioridade}
    C1 -->|alguma disparou| LOCK([Nível 3 travado<br/>nenhuma camada rebaixa])
    C1 -->|nenhuma| C2{Camada 2<br/>Regras do perfil}
    C2 -->|alguma disparou| N2([Nível 1 ou 2])
    C2 -->|nenhuma| C3[Camada 3<br/>Escore ordinal auxiliar]
    C3 --> N3([Nível 0, 1 ou 2])
    LOCK --> C4[Camada 4<br/>Necessidades + roteamento]
    N2 --> C4
    N3 --> C4
    C4 --> OUT[TriageDecision<br/>prioridade, motivo,<br/>necessidades, serviço]
```

---

## 2. O que preservar obrigatoriamente

Estas são restrições duras. Qualquer PR que as viole deve ser rejeitado em revisão.

1. **Zero `eval()` / `new Function()`.** O `src/lib/ruleEngine.ts` com parser AST recursivo descendente é patrimônio de segurança do projeto. A Fase 3 **estende** o avaliador por novas funções-helper resolvidas ANTES da validação de caracteres — nunca relaxando a validação.
2. **Isolamento multi-tenant.** Toda query nova carrega `municipalityId`. Nenhuma rota do v2 pode aceitar um `sessionId` sem verificar a que município pertence (prevenção de IDOR/BOLA).
3. **Consentimento LGPD prévio.** O v2 não altera o ponto de coleta do aceite. Continua obrigatório antes de qualquer persistência de dado pessoal.
4. **Supressão celular `< 5`** em todo relatório agregado. As novas dimensões (`prioridade`, `necessidades`) entram nos relatórios **sujeitas à mesma regra**.
5. **Mascaramento por papel.** O papel `ti` continua sem ver dados nominais. Necessidades como `APOIO_PSICOSSOCIAL` são dado sensível adicional — ver Fase 12.
6. **Fallbacks em cadeia.** O v2 adiciona um nível de fallback (serviço inexistente → UBS territorial), não remove nenhum dos existentes.
7. **Fallback de compatibilidade do grafo.** Municípios sem `nodes`/`edges` continuam usando o caminho linear `displayIf`.
8. **CSS nativo com tokens HSL.** Nenhuma biblioteca de estilo nova.
9. **Build Docker standalone.** Nenhuma dependência nova que quebre o multi-stage do Node 20 Alpine. **O motor v2 não adiciona nenhuma dependência de runtime.**
10. **Escopo travado em hanseníase.** O motor v2 atende **exclusivamente** workspaces de hanseníase. Workspaces de dengue, tuberculose e quiz **permanecem no v1, sem nenhuma alteração**. Ao mesmo tempo, nada no v2 pode ser hard-coded para hanseníase: regras, necessidades e roteamento vivem em JSON por workspace, de modo que uma patologia futura seja um **catálogo novo**, não um refactor. Ver [seção 19](#19-pontos-de-extensão-preparados-não-implementar-agora).

---

## 3. Mapa de impacto por arquivo

| Arquivo / diretório | Ação | Risco | Fase |
| --- | --- | --- | --- |
| `prisma/schema.prisma` | Alterar (aditivo) | Baixo | 1 |
| `prisma/migrations/` | Nova migration + backfill | Médio | 1 |
| `prisma/seed.ts` | Atualizar seed de Arari | Baixo | 1, 6 |
| `src/lib/triage/` | **Novo diretório** | Baixo | 2, 4, 5 |
| `src/lib/ruleEngine.ts` | Estender (aditivo) | **Alto** — é o núcleo de segurança | 3 |
| `src/lib/defaultFormConfig.ts` | Reescrever a árvore mestre da hanseníase | Médio | 6 |
| `src/lib/templates/defaultDengueConfig.ts` | **Nenhuma ação** — permanece no v1 | — | — |
| `src/lib/templates/defaultTuberculoseConfig.ts` | **Nenhuma ação** — permanece no v1 | — | — |
| `src/lib/defaultQuizConfig.ts` | **Nenhuma ação** — permanece no v1 | — | — |
| `src/lib/templates/index.ts` | Acrescentar campo `patologia` a cada template | Baixo | 1 |
| `src/app/api/submit/route.ts` | Refatorar (dual-run) | **Alto** | 8 |
| `src/app/api/form/route.ts` | Expor `motorVersao` e `camadas` | Baixo | 8 |
| `src/app/page.tsx` | Tela de perfil, resultado, prazo | Médio | 9 |
| `src/app/[slug]/**` | Herdam de `page.tsx` | Baixo | 9 |
| `src/components/FlowBuilder/PropertiesSidebar.tsx` | Novos campos do RuleNode | Médio | 7 |
| `src/components/FlowBuilder/nodes/RuleNode.tsx` | Badge de camada | Baixo | 7 |
| `src/app/municipio/page.tsx` | Fila por prioridade + necessidades | Médio | 10 |
| `src/components/HealthUnitsManager.tsx` | Campo `capacidades` | Baixo | 5 |
| `src/app/api/admin/reports/route.ts` | Novas dimensões com supressão | Médio | 10, 12 |
| `src/app/api/municipio/export/route.ts` | Novas colunas sanitizadas | Baixo | 10 |
| `src/lib/whatsapp.ts` | Fila assíncrona | Médio | 11 |
| `src/lib/triage/__tests__/` | **Novo** — 20 casos | Baixo | 13 |

---

## Fase 0 — Guard-rails e feature flag

**Objetivo:** tornar impossível que o v2 cause dano antes de ser validado.

### 0.1 Feature flag por município e por workspace

Três estados, nesta ordem de promoção:

| Estado | Comportamento | Quem vê o quê |
| --- | --- | --- |
| `v1` | Só o motor antigo roda | Cidadão e equipe veem v1 |
| `shadow` | **Ambos rodam.** v1 decide o que é exibido e persistido como resultado oficial; v2 roda e grava em tabela separada | Cidadão vê v1. Painel mostra v2 só para `superadmin`, rotulado "simulação" |
| `v2` | Só o motor novo roda | Cidadão e equipe veem v2 |

> **Regra de promoção:** um município só sai de `shadow` para `v2` depois de **no mínimo 200 sessões** comparadas e **zero divergências do tipo "v1 classificou mais alto que v2"** não justificadas. Divergência no sentido oposto (v2 mais alto) é esperada e aceitável.

### 0.2 Kill-switch

Além do flag por município, uma variável de ambiente global `TRIAGE_ENGINE_KILL_SWITCH=v1` força **todos** os municípios de volta ao v1 sem deploy. Deve ser lida a cada requisição, não cacheada em módulo.

### 0.3 Nunca quebrar a resposta ao cidadão

Toda execução do v2 em modo `shadow` roda dentro de `try/catch` com timeout curto. Exceção ou estouro de tempo → log estruturado, `shadowStatus = 'erro'`, e a requisição segue normalmente com o v1. **Em modo sombra, o v2 jamais pode fazer uma triagem falhar.**

```ts
// src/lib/triage/shadow.ts
export async function runShadowSafely(
  input: TriageInput,
  catalog: RuleCatalog,
): Promise<ShadowOutcome> {
  const started = Date.now();
  try {
    const decision = await withTimeout(evaluateV2(input, catalog), 250);
    return { status: 'ok', decision, durationMs: Date.now() - started };
  } catch (err) {
    // NUNCA relança. O shadow é observação, não caminho crítico.
    logStructured('triage.shadow.error', { message: String(err) });
    return { status: 'erro', erro: String(err), durationMs: Date.now() - started };
  }
}
```

---

## Fase 1 — Banco de dados (Prisma)

**Princípio:** toda alteração é **aditiva**. Nenhuma coluna existente é removida ou renomeada nesta fase. `score`, `classificacao` e `alertas` continuam sendo gravados durante toda a transição.

### 1.1 Deltas no `schema.prisma`

```prisma
// ─────────────────────────────────────────────────────────
// ENUMS NOVOS
// ─────────────────────────────────────────────────────────

enum TriagePriority {
  NIVEL_0   // Sem sinal prioritário
  NIVEL_1   // Avaliação programada
  NIVEL_2   // Avaliação em breve
  NIVEL_3   // Prioridade de avaliação
}

// ⚠️ NECESSIDADES NÃO SÃO ENUM DO BANCO — e isso é deliberado.
//
// Hoje existem exatamente 9, todas de hanseníase (listadas em
// src/lib/triage/needs.hanseniase.ts e validadas na carga do catálogo).
// Guardá-las como String[] custa zero agora e evita uma migration de banco
// no dia em que outra patologia precisar das suas próprias necessidades.
// A validação é feita em runtime contra o catálogo do workspace, que é
// estrito: necessidade fora da lista → catálogo rejeitado, não aceito.
//
// Em outras palavras: a rigidez está na validação, não no schema.

enum TriageProfile {
  SUSPEITO
  CONTATO
  PESSOA_ACOMETIDA
}

enum EngineMode {
  v1
  shadow
  v2
}

// ─────────────────────────────────────────────────────────
// MUNICIPALITY — flag e catálogo
// ─────────────────────────────────────────────────────────

model Municipality {
  // ... campos existentes preservados ...
  motorVersao        EngineMode @default(v1)
  configRoteamento   Json?      // matriz necessidade → tipo de serviço
  politicaContato    Json?      // ver 5.4: NIVEL_1 ou NIVEL_2 p/ contato nunca examinado
}

// ─────────────────────────────────────────────────────────
// FORM WORKSPACE — catálogo de regras versionado
// ─────────────────────────────────────────────────────────

model FormWorkspace {
  // ... campos existentes preservados ...
  motorVersao        EngineMode @default(v1)   // sobrepõe o do município
  catalogoRegras     Json?                      // RuleCatalog v2 (ver Fase 4)
  versaoQuestionario String     @default("1.0.0")
  versaoCatalogo     String     @default("1.0.0")
  patologia          String     @default("hanseniase")  // chave de elegibilidade do v2
}

// ─────────────────────────────────────────────────────────
// RESPONSE SESSION — perfil de entrada
// ─────────────────────────────────────────────────────────

model ResponseSession {
  // ... campos existentes preservados ...
  perfil TriageProfile?

  @@index([municipalityId, perfil, createdAt])
}

// ─────────────────────────────────────────────────────────
// TRIAGE RESULT — campos v2 (todos opcionais na transição)
// ─────────────────────────────────────────────────────────

model TriageResult {
  // ── campos v1, PRESERVADOS ──
  id              String   @id @default(uuid())
  sessionId       String   @unique
  score           Int
  classificacao   String
  alertas         String
  unidadeIndicada String?
  regrasAplicadas String

  // ── campos v2 ──
  prioridade        TriagePriority?
  motivo            String?          // frase de relato, nunca diagnóstica
  motivoRegraId     String?          // qual regra gerou o motivo
  necessidades      String[]         @default([])  // validadas pelo catálogo
  scoreOrdinal      Int?             // soma da escala 0/1/2/3
  camadaDecisora    Int?             // 1, 2 ou 3
  servicoTipo       String?          // ex: "REFERENCIA_DERMATONEUROLOGICA"
  servicoUnitId     String?
  usouFallback      Boolean          @default(false)
  motivoFallback    String?
  falhaSeguraAtiva  Boolean          @default(false)
  falhaSeguraMotivo String?
  prazoDias         Int?

  // ── proveniência / auditoria ──
  motorVersao        EngineMode?
  versaoQuestionario String?
  versaoCatalogo     String?
  regrasDisparadas   Json?           // [{ id, camada, prioridade, necessidades }]

  @@index([classificacao])
  @@index([prioridade])
  @@index([usouFallback])
}

// ─────────────────────────────────────────────────────────
// SHADOW RUN — comparação v1 × v2 (tabela nova, descartável)
// ─────────────────────────────────────────────────────────

model TriageShadowRun {
  id                String   @id @default(uuid())
  sessionId         String   @unique
  municipalityId    String
  workspaceId       String?

  v1Classificacao   String
  v1Score           Int
  v2Prioridade      TriagePriority?
  v2Necessidades    String[]         @default([])
  v2CamadaDecisora  Int?
  v2RegrasDisparadas Json?

  divergencia       String?          // "igual" | "v2_maior" | "v2_menor" | "erro"
  status            String           // "ok" | "erro"
  erro              String?
  durationMs        Int?
  versaoCatalogo    String?
  createdAt         DateTime @default(now())

  @@index([municipalityId, divergencia, createdAt])
  @@index([createdAt])
}

// ─────────────────────────────────────────────────────────
// HEALTH UNIT — capacidades para roteamento
// ─────────────────────────────────────────────────────────

model HealthUnit {
  // ... campos existentes preservados ...
  capacidades  String[] @default([])  // ex: ["CURATIVO","AVALIACAO_CONTATO"]
  ehReferencia Boolean  @default(false)
  ehFallback   Boolean  @default(false)  // UBS territorial coordenadora

  @@index([municipalityId, ehFallback])
}
```

> **Nota sobre arrays:** PostgreSQL suporta arrays nativos e o Prisma os mapeia bem. O export CSV serializa com `|` como separador. Se a equipe preferir `Json` por compatibilidade de ferramentas de BI, perde-se o índice — não compensa.

### 1.2 Migration e backfill

```bash
npx prisma migrate dev --name motor_triagem_v2_aditivo
```

Script de backfill (`prisma/backfill/v2-priority.ts`), idempotente, em lotes de 500:

```ts
// Mapa de compatibilidade v1 → v2, usado SOMENTE para dados históricos.
// Não é o caminho de decisão do motor novo.
const MAPA_LEGADO: Record<string, TriagePriority> = {
  INFORMATIVO:          'NIVEL_0',
  ATENCAO:              'NIVEL_1',
  PROCURAR_UBS:         'NIVEL_2',
  PRIORIDADE_AVALIACAO: 'NIVEL_3',
};
```

O backfill preenche `prioridade` e `motorVersao = 'v1'` nos registros históricos, para que os painéis possam ordenar por uma coluna só. **Não preenche `necessidades`** — dado histórico não tem essa informação, e inventá-la seria falsificar prontuário. Registros antigos ficam com `necessidades = []` e o painel os rotula como "triagem anterior ao motor v2".

### 1.3 Sentido único da migração

A migration é aditiva, então o rollback de schema é desnecessário: basta voltar o `motorVersao` para `v1`. **Nunca escrever uma migration que apague `score`, `classificacao` ou `alertas` antes de 6 meses de v2 estável em todos os municípios.**

---

## Fase 2 — Contratos TypeScript do motor

Novo diretório `src/lib/triage/`. Nenhuma dependência externa.

```
src/lib/triage/
├── types.ts              # contratos
├── normalize.ts          # respostas cruas → fatos tipados
├── engine.ts             # orquestrador das 4 camadas
├── layers/
│   ├── layer1-critical.ts
│   ├── layer2-profile.ts
│   ├── layer3-ordinal.ts
│   └── layer4-needs.ts
├── routing.ts            # necessidade + prioridade → serviço
├── catalog.ts            # carga e validação do RuleCatalog
├── messages.ts           # textos por prioridade (nunca diagnósticos)
├── shadow.ts             # execução em modo sombra
└── __tests__/
    ├── cases.fixture.ts  # os 20 casos
    └── engine.test.ts
```

### 2.1 `types.ts`

```ts
export type TriagePriority = 'NIVEL_0' | 'NIVEL_1' | 'NIVEL_2' | 'NIVEL_3';
export type TriageProfile  = 'SUSPEITO' | 'CONTATO' | 'PESSOA_ACOMETIDA';

/**
 * Necessidade = string livre no banco, estrita no catálogo.
 * Hoje só existe o conjunto de hanseníase, abaixo.
 */
export type CareNeed = string;

// src/lib/triage/needs.hanseniase.ts — ÚNICO conjunto implementado.
export const NEEDS_HANSENIASE = [
  'AVALIACAO_DERMATONEUROLOGICA',
  'AVALIACAO_CONTATO',
  'ACOMPANHAMENTO_TRATAMENTO',
  'REAVALIACAO_POS_ALTA',
  'CURATIVO',
  'REABILITACAO',
  'AVALIACAO_OCULAR',
  'APOIO_PSICOSSOCIAL',
  'CONTATO_SINTOMATICO',
] as const;

export type NeedHanseniase = typeof NEEDS_HANSENIASE[number];

/**
 * Registro de conjuntos por patologia. Tem UMA entrada.
 * É o ponto de extensão: uma patologia futura acrescenta uma chave aqui
 * e um catálogo — nada mais no motor muda.
 */
export const NEEDS_BY_PATHOLOGY: Record<string, readonly string[]> = {
  hanseniase: NEEDS_HANSENIASE,
};

/** Ordem canônica. Usada para comparar e para "a mais alta vence". */
export const PRIORITY_ORDER: TriagePriority[] =
  ['NIVEL_0', 'NIVEL_1', 'NIVEL_2', 'NIVEL_3'];

export function maxPriority(a: TriagePriority, b: TriagePriority): TriagePriority {
  return PRIORITY_ORDER.indexOf(a) >= PRIORITY_ORDER.indexOf(b) ? a : b;
}

export interface TriageInput {
  profile: TriageProfile;
  /** fieldId → valor normalizado (string | string[] | null para "não sei") */
  responses: Record<string, string | string[] | null>;
  /** faixa etária, quando coletada no mini-cadastro */
  faixaEtaria?: 'menor_15' | '15_59' | '60_mais' | null;
  municipalityId: string;
  workspaceId?: string | null;
}

export interface RuleHit {
  id: string;                  // ex: "R1_PELE_SENSIBILIDADE"
  camada: 1 | 2 | 3;
  prioridadeMinima: TriagePriority;
  necessidades: CareNeed[];
  motivo: string;              // frase de RELATO, nunca diagnóstica
  travaPrioridade: boolean;    // true só na Camada 1
}

export interface TriageDecision {
  prioridade: TriagePriority;
  motivo: string;
  motivoRegraId: string | null;
  necessidades: CareNeed[];
  scoreOrdinal: number;
  camadaDecisora: 1 | 2 | 3;
  regrasDisparadas: RuleHit[];
  falhaSegura: { ativa: boolean; motivo?: string };
  prazoDias: number | null;
  /** preenchido pela Camada 4 / routing */
  roteamento: RoutingResult | null;
  proveniencia: {
    motorVersao: 'v2';
    versaoQuestionario: string;
    versaoCatalogo: string;
    avaliadoEm: string;        // ISO
  };
}

export interface RoutingResult {
  servicoTipo: string;
  unidadeId: string | null;
  unidadeNome: string | null;
  usouFallback: boolean;
  motivoFallback?: string;
  distanciaKm?: number | null;
}
```

### 2.2 Invariantes do motor (testáveis)

Estas cinco invariantes devem ter teste próprio. São a tradução em código das regras clínicas.

```ts
// INV-1: nenhuma camada posterior rebaixa um travamento da Camada 1.
// INV-2: necessidade NUNCA eleva prioridade por si só.
//        A única exceção são as regras R4/R6/R7, que são regras de Camada 1
//        e que, além de elevar, também geram necessidade.
// INV-3: APOIO_PSICOSSOCIAL tem peso ordinal 0 e não aparece em nenhuma
//        regra de Camada 1 ou 2 como condição de elevação.
// INV-4: perfil CONTATO com exposição relevante nunca produz NIVEL_0.
// INV-5: falhaSegura.ativa === true implica prioridade >= NIVEL_2.
```

---

## Fase 3 — Extensão segura do RuleEngine (AST)

> ⚠️ **Esta é a fase de maior risco do projeto.** O `ruleEngine.ts` é a barreira contra RCE. Toda alteração aqui exige revisão por dois desenvolvedores e cobertura de teste incluindo payloads maliciosos.

### 3.1 Como o avaliador funciona hoje (e por que isso é bom)

```
expressão → substituição de hasVal()/hasAnyVal() por "true"/"false"
          → validação estrita de caracteres (só true|false|&&|||!|()|espaço)
          → parser recursivo descendente
          → booleano
```

A segurança vem de um fato simples: **depois da substituição, a string não contém mais nada além de literais booleanos e operadores.** Qualquer caractere fora desse alfabeto aborta a avaliação.

### 3.2 A regra de ouro da extensão

> **Novas funções são adicionadas como novos substituidores, executados ANTES da validação de caracteres. A validação de caracteres NUNCA é afrouxada.**

Isso significa: cada helper novo recebe argumentos, é resolvido em TypeScript puro, e devolve `"true"` ou `"false"` para a string. O parser continua vendo apenas booleanos.

### 3.3 Helpers novos a implementar

| Helper | Assinatura | Para quê |
| --- | --- | --- |
| `hasVal` | `hasVal("CAMPO","VALOR")` | **já existe** |
| `hasAnyVal` | `hasAnyVal("CAMPO",["A","B"])` | **já existe** |
| `hasAllVal` | `hasAllVal("CAMPO",["A","B"])` | múltipla escolha com N marcações |
| `isUnknown` | `isUnknown("CAMPO")` | resposta "não sei" → falha segura |
| `isAnswered` | `isAnswered("CAMPO")` | campo preenchido, qualquer valor |
| `countVal` | `countVal("CAMPO",">=",2)` | contagem em múltipla escolha |
| `inProfile` | `inProfile("CONTATO")` | regra específica de perfil |
| `inAge` | `inAge("menor_15")` | modificador etário |
| `ordinalAtLeast` | `ordinalAtLeast("CAMPO",2)` | escala 0/1/2/3 sem expor número cru |

### 3.4 Implementação da extensão

```ts
// src/lib/ruleEngine.ts  (trecho estendido)

type ResolverCtx = {
  responses: Record<string, string | string[] | null>;
  profile: string;
  faixaEtaria: string | null;
  ordinals: Record<string, number>;
};

/**
 * Cada entrada: regex de captura + função que resolve para boolean.
 * O regex é deliberadamente restritivo:
 *   - nomes de campo: [A-Z0-9_]{1,64}
 *   - valores: [a-z0-9_]{1,64}
 * Nada de aspas aninhadas, escapes, unicode ou espaços dentro dos literais.
 */
const RESOLVERS: Array<{ re: RegExp; fn: (m: RegExpExecArray, c: ResolverCtx) => boolean }> = [
  {
    re: /hasVal\(\s*"([A-Z0-9_]{1,64})"\s*,\s*"([a-z0-9_]{1,64})"\s*\)/g,
    fn: (m, c) => asArray(c.responses[m[1]]).includes(m[2]),
  },
  {
    re: /hasAnyVal\(\s*"([A-Z0-9_]{1,64})"\s*,\s*\[((?:"[a-z0-9_]{1,64}"\s*,?\s*)+)\]\s*\)/g,
    fn: (m, c) => {
      const vals = parseLiteralList(m[2]);
      const got  = asArray(c.responses[m[1]]);
      return vals.some(v => got.includes(v));
    },
  },
  {
    re: /hasAllVal\(\s*"([A-Z0-9_]{1,64})"\s*,\s*\[((?:"[a-z0-9_]{1,64}"\s*,?\s*)+)\]\s*\)/g,
    fn: (m, c) => {
      const vals = parseLiteralList(m[2]);
      const got  = asArray(c.responses[m[1]]);
      return vals.every(v => got.includes(v));
    },
  },
  {
    re: /isUnknown\(\s*"([A-Z0-9_]{1,64})"\s*\)/g,
    fn: (m, c) => {
      const v = c.responses[m[1]];
      if (v === null) return true;
      return asArray(v).includes('nao_sei');
    },
  },
  {
    re: /isAnswered\(\s*"([A-Z0-9_]{1,64})"\s*\)/g,
    fn: (m, c) => asArray(c.responses[m[1]]).length > 0,
  },
  {
    // operador restrito a um conjunto fechado; número limitado a 2 dígitos
    re: /countVal\(\s*"([A-Z0-9_]{1,64})"\s*,\s*"(>=|<=|>|<|==)"\s*,\s*(\d{1,2})\s*\)/g,
    fn: (m, c) => compareNum(asArray(c.responses[m[1]]).length, m[2], Number(m[3])),
  },
  {
    re: /inProfile\(\s*"(SUSPEITO|CONTATO|PESSOA_ACOMETIDA)"\s*\)/g,
    fn: (m, c) => c.profile === m[1],
  },
  {
    re: /inAge\(\s*"(menor_15|15_59|60_mais)"\s*\)/g,
    fn: (m, c) => c.faixaEtaria === m[1],
  },
  {
    re: /ordinalAtLeast\(\s*"([A-Z0-9_]{1,64})"\s*,\s*([0-3])\s*\)/g,
    fn: (m, c) => (c.ordinals[m[1]] ?? 0) >= Number(m[2]),
  },
];

const ALFABETO_SEGURO = /^[\s()!&|truefals]*$/;  // após substituição

export function evaluateCondition(expr: string, ctx: ResolverCtx): boolean {
  if (typeof expr !== 'string' || expr.length > 1000) {
    throw new RuleEngineError('EXPR_INVALIDA', 'Expressão ausente ou longa demais');
  }

  let s = expr;
  for (const { re, fn } of RESOLVERS) {
    s = s.replace(re, (...args) => {
      const m = args.slice(0, -2) as unknown as RegExpExecArray;
      return fn(m, ctx) ? 'true' : 'false';
    });
  }

  // ⛔ BARREIRA. Se sobrou QUALQUER coisa que não seja booleano/operador,
  // a expressão é rejeitada — inclusive uma chamada de função mal escrita.
  if (!ALFABETO_SEGURO.test(s)) {
    throw new RuleEngineError('EXPR_NAO_SANITIZADA', 'Caractere não permitido após substituição');
  }

  return parseBooleanExpression(s);   // parser AST existente, intocado
}
```

### 3.5 Testes de segurança obrigatórios

Cada um destes payloads deve lançar `EXPR_NAO_SANITIZADA`, e **nenhum** deve executar:

```ts
const PAYLOADS_MALICIOSOS = [
  'process.exit(1)',
  'require("fs").readFileSync("/etc/passwd")',
  'hasVal("A","b") || global.process.env.DATABASE_URL',
  'constructor.constructor("return process")()',
  '(()=>{})()',
  'hasVal("A","b"); fetch("https://evil.example")',
  'hasVal("A","b") || this.x',
  '__proto__',
  'hasVal("A","b\\") || true || hasVal(\\"A","b")',  // tentativa de escape
  'hasVal("A","b") && [].constructor',
  'ordinalAtLeast("A", 9)',                           // fora do range 0-3 → não substitui → barreira
];
```

> **Teste de regressão adicional:** a suíte deve verificar que uma expressão com função **desconhecida** (`hasFoo("A","b")`) é rejeitada, e não silenciosamente tratada como falsa. Rejeição explícita → falha segura; silêncio → falso negativo clínico.

### 3.6 Falha segura no avaliador

Qualquer `RuleEngineError` durante a avaliação de uma regra:

1. **não** aborta a triagem;
2. marca `falhaSegura.ativa = true` com o id da regra;
3. força `prioridade >= NIVEL_2`;
4. grava `AuditLog` com ação `"Falha na avaliação de regra clínica"`;
5. emite log estruturado para alerta de monitoramento.

---

## Fase 4 — Catálogo de regras versionado

As regras saem do código e viram **dados**, por workspace, em `FormWorkspace.catalogoRegras`.

### 4.1 Formato do `RuleCatalog`

O campo `patologia` é obrigatório e, nesta entrega, **só o valor `"hanseniase"` é aceito** — ver a trava de elegibilidade em 8.2.1.

```jsonc
{
  "versao": "2.0.0",
  "patologia": "hanseniase",
  "prazos": { "NIVEL_0": null, "NIVEL_1": 30, "NIVEL_2": 10, "NIVEL_3": 2 },

  "camada1": [
    {
      "id": "R1_PELE_SENSIBILIDADE",
      "condicao": "hasVal(\"MANCHA_PRESENTE\",\"sim\") && hasVal(\"MANCHA_SENSIBILIDADE\",\"alterada\")",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["AVALIACAO_DERMATONEUROLOGICA"],
      "motivo": "Relatou mancha com alteração de sensibilidade",
      "travaPrioridade": true,
      "evidencia": "A",
      "fonte": "WHO cardinal signs; PCDT 2022"
    },
    {
      "id": "R2_MOTOR",
      "condicao": "hasVal(\"FRAQUEZA\",\"sim\")",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["AVALIACAO_DERMATONEUROLOGICA", "REABILITACAO"],
      "motivo": "Relatou perda de força em mão ou pé",
      "travaPrioridade": true,
      "evidencia": "A"
    },
    {
      "id": "R3_NEURAL_PROGRESSIVO",
      "condicao": "hasAnyVal(\"SINTOMA_SENSITIVO_LOCAL\",[\"maos\",\"pes\"]) && (hasVal(\"SINTOMA_SENSITIVO_PIORA\",\"sim\") || hasVal(\"SINTOMA_SENSITIVO_FUNCAO\",\"sim\"))",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["AVALIACAO_DERMATONEUROLOGICA"],
      "motivo": "Relatou sintoma nos nervos com piora ou perda de função",
      "travaPrioridade": true,
      "evidencia": "A/B"
    },
    {
      "id": "R4_FERIDA_NEURAL",
      "condicao": "hasVal(\"FERIDA_PRESENTE\",\"sim\") && hasVal(\"FERIDA_LOCAL_DORMENTE\",\"sim\")",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["AVALIACAO_DERMATONEUROLOGICA", "CURATIVO"],
      "motivo": "Relatou ferida que não sara em local dormente",
      "travaPrioridade": true,
      "evidencia": "A/B"
    },
    {
      "id": "R5_ACOMETIDA_NEURAL_NOVO",
      "condicao": "inProfile(\"PESSOA_ACOMETIDA\") && hasAnyVal(\"EX_PROBLEMA\",[\"dormencia\",\"dor\"]) && (hasVal(\"EX_PROBLEMA_NOVO\",\"sim\") || isUnknown(\"EX_PROBLEMA_NOVO\"))",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["REAVALIACAO_POS_ALTA", "AVALIACAO_DERMATONEUROLOGICA"],
      "motivo": "Relatou queixa nos nervos que começou ou piorou recentemente",
      "travaPrioridade": true,
      "evidencia": "A/B",
      "nota": "Possível episódio reacional ou neurite. O app NÃO nomeia reação."
    },
    {
      "id": "R6_OCULAR",
      "condicao": "inProfile(\"PESSOA_ACOMETIDA\") && hasVal(\"EX_PROBLEMA\",\"olhos\")",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["AVALIACAO_OCULAR", "REAVALIACAO_POS_ALTA"],
      "motivo": "Relatou problema nos olhos",
      "travaPrioridade": true,
      "evidencia": "B"
    },
    {
      "id": "R7_CONTATO_SINTOMATICO",
      "condicao": "hasVal(\"CONTATO_RELEVANTE\",\"sim\") && (hasVal(\"MANCHA_SENSIBILIDADE\",\"alterada\") || hasVal(\"FRAQUEZA\",\"sim\") || hasVal(\"SINTOMA_SENSITIVO_PIORA\",\"sim\"))",
      "prioridadeMinima": "NIVEL_3",
      "necessidades": ["CONTATO_SINTOMATICO", "AVALIACAO_CONTATO", "AVALIACAO_DERMATONEUROLOGICA"],
      "motivo": "Relatou contato com caso e sinal de maior relevância",
      "travaPrioridade": true,
      "evidencia": "A/B"
    }
  ],

  "camada2": [
    {
      "id": "C2_CONTATO_NUNCA_EXAMINADO",
      "condicao": "hasVal(\"CONTATO_RELEVANTE\",\"sim\") && (hasVal(\"CONTATO_JA_EXAMINADO\",\"nao\") || isUnknown(\"CONTATO_JA_EXAMINADO\"))",
      "prioridadeMinima": "@politicaContato",
      "necessidades": ["AVALIACAO_CONTATO"],
      "motivo": "Contato que ainda não foi examinado",
      "evidencia": "A"
    },
    {
      "id": "C2_CONTATO_EXAMINADO",
      "condicao": "hasVal(\"CONTATO_RELEVANTE\",\"sim\") && hasVal(\"CONTATO_JA_EXAMINADO\",\"sim\")",
      "prioridadeMinima": "NIVEL_1",
      "necessidades": ["AVALIACAO_CONTATO"],
      "motivo": "Contato em acompanhamento de vigilância",
      "evidencia": "A"
    },
    {
      "id": "C2_TRATAMENTO_DESCONTINUADO",
      "condicao": "hasAnyVal(\"EX_SITUACAO\",[\"interrompi\",\"nao_sei\"])",
      "prioridadeMinima": "NIVEL_2",
      "necessidades": ["ACOMPANHAMENTO_TRATAMENTO"],
      "motivo": "Tratamento interrompido ou situação a confirmar",
      "evidencia": "A/B"
    },
    {
      "id": "C2_EM_TRATAMENTO",
      "condicao": "hasVal(\"EX_SITUACAO\",\"em_tratamento\")",
      "prioridadeMinima": "NIVEL_1",
      "necessidades": ["ACOMPANHAMENTO_TRATAMENTO"],
      "motivo": "Em tratamento, acompanhamento de rotina",
      "evidencia": "A"
    },
    {
      "id": "C2_SINAIS_AVANCADOS",
      "condicao": "hasVal(\"FACE_ALTERACAO\",\"sim\")",
      "prioridadeMinima": "NIVEL_2",
      "necessidades": ["AVALIACAO_DERMATONEUROLOGICA"],
      "motivo": "Relatou alterações no rosto, orelhas, cílios ou sobrancelhas",
      "evidencia": "A",
      "nota": "Sinal tardio. NÃO é marcador de detecção precoce — ver nota do estudo QSH."
    },
    {
      "id": "C2_FERIDA_SEM_DEFICIT",
      "condicao": "hasVal(\"FERIDA_PRESENTE\",\"sim\") && hasVal(\"FERIDA_LOCAL_DORMENTE\",\"nao\")",
      "prioridadeMinima": "NIVEL_2",
      "necessidades": ["CURATIVO"],
      "motivo": "Relatou ferida que não sara",
      "evidencia": "B"
    },
    {
      "id": "C2_DIFICULDADE_FUNCIONAL",
      "condicao": "hasAnyVal(\"EX_PROBLEMA\",[\"caminhar\",\"segurar\"])",
      "prioridadeMinima": "NIVEL_1",
      "necessidades": ["REABILITACAO"],
      "motivo": "Relatou dificuldade nas atividades do dia a dia",
      "evidencia": "B"
    },
    {
      "id": "C2_PSICOSSOCIAL",
      "condicao": "hasVal(\"QUER_CONVERSAR\",\"sim\")",
      "prioridadeMinima": "NIVEL_0",
      "necessidades": ["APOIO_PSICOSSOCIAL"],
      "motivo": "Pediu para conversar com a equipe",
      "evidencia": "B",
      "pesoNaPrioridade": 0,
      "nota": "NUNCA eleva prioridade clínica. prioridadeMinima NIVEL_0 é intencional."
    }
  ],

  "camada3": {
    "ordinais": [
      { "campo": "MANCHA_PRESENTE",            "quando": "hasVal(\"MANCHA_PRESENTE\",\"sim\")",                 "valor": 1 },
      { "campo": "MANCHA_QUANTIDADE_VARIAS",   "quando": "hasVal(\"MANCHA_QUANTIDADE\",\"varias\")",            "valor": 1 },
      { "campo": "MANCHA_TEMPO_LONGO",         "quando": "hasVal(\"MANCHA_TEMPO\",\"mais_3_meses\")",           "valor": 1 },
      { "campo": "SENSITIVO_SEM_PROGRESSAO",   "quando": "isAnswered(\"SINTOMA_SENSITIVO_LOCAL\")",             "valor": 2 },
      { "campo": "CONTATO_CONVIVENCIA",        "quando": "hasVal(\"CONTATO_RELEVANTE\",\"sim\")",               "valor": 1 }
    ],
    "limiar": {
      "NIVEL_2": { "itensValor2": 2, "ou": { "itensValor1": 3 } },
      "NIVEL_1": { "itensValor1": 1 }
    }
  },

  "falhaSegura": {
    "camposCriticos": [
      "MANCHA_SENSIBILIDADE",
      "FRAQUEZA",
      "FERIDA_LOCAL_DORMENTE",
      "EX_PROBLEMA_NOVO",
      "CONTATO_JA_EXAMINADO"
    ],
    "prioridadeMinima": "NIVEL_2",
    "motivo": "Alguma resposta importante ficou em dúvida"
  }
}
```

### 4.2 Validação do catálogo

`catalog.ts` valida na carga e **recusa** catálogos inválidos (caindo para o v1 e alertando o superadmin):

- `patologia` é `"hanseniase"` — qualquer outro valor rejeita o catálogo, e o workspace fica em v1;
- toda `condicao` passa pelo sanitizador do `ruleEngine` com um contexto vazio (teste de forma, não de valor);
- toda `necessidade` pertence a `NEEDS_BY_PATHOLOGY[patologia]`;
- toda `prioridadeMinima` pertence a `TriagePriority` ou é o token `@politicaContato`;
- **nenhuma regra de camada1 ou camada2 com `prioridadeMinima >= NIVEL_1` pode ter `APOIO_PSICOSSOCIAL` como única necessidade** (guarda da INV-3);
- `camada1` só aceita `travaPrioridade: true`;
- ids únicos; `motivo` não vazio e sem as palavras proibidas (ver 4.3).

### 4.3 Linter de linguagem (automatizado)

Um teste de CI varre **todos** os `motivo` e textos de mensagem do catálogo e falha o build se encontrar:

```ts
const TERMOS_PROIBIDOS = [
  'você tem hanseníase', 'tem hanseníase', 'diagnóstico', 'diagnosticado',
  'caso confirmado', 'caso provável', 'resultado positivo', 'positivo para',
  'multibacilar', 'paucibacilar', 'virchowiana', 'tuberculoide', 'dimorfa',
  'sinal cardinal', 'neurite', 'reação hansênica', 'grau 2', 'GIF',
  'bacilo', 'contagioso',
];
```

> Esta é a defesa mais barata e mais eficaz contra o risco regulatório do produto: impede que um gestor municipal, editando textos no Flow Builder, transforme uma orientação em um laudo.

---

## Fase 5 — Necessidades e roteamento municipal

### 5.1 Princípio

```
regra clínica  →  necessidade   (do SISTEMA, igual em todo lugar)
necessidade    →  tipo de serviço (do SISTEMA)
tipo de serviço → unidade concreta (do MUNICÍPIO, cadastrada)
sem cadastro   → fallback UBS territorial (SEMPRE existe)
```

### 5.2 Matriz padrão (`configRoteamento`)

```jsonc
{
  "versao": "1.0.0",
  "mapa": {
    "AVALIACAO_DERMATONEUROLOGICA": {
      "NIVEL_3": { "tipo": "REFERENCIA_DERMATONEUROLOGICA", "alternativo": "UBS_CAPACITADA" },
      "default": { "tipo": "UBS_TERRITORIAL" }
    },
    "AVALIACAO_CONTATO":         { "default": { "tipo": "UBS_TERRITORIAL" } },
    "ACOMPANHAMENTO_TRATAMENTO": { "default": { "tipo": "EQUIPE_HANSENIASE" } },
    "REAVALIACAO_POS_ALTA":      { "default": { "tipo": "REFERENCIA_DERMATONEUROLOGICA" } },
    "CURATIVO":                  { "default": { "tipo": "SALA_CURATIVO" } },
    "REABILITACAO":              { "default": { "tipo": "REABILITACAO" } },
    "AVALIACAO_OCULAR":          { "default": { "tipo": "OFTALMOLOGIA" } },
    "APOIO_PSICOSSOCIAL":        { "default": { "tipo": "PSICOSSOCIAL", "fallback": "EQUIPE_APS" } },
    "CONTATO_SINTOMATICO":       { "default": { "tipo": "REFERENCIA_DERMATONEUROLOGICA" } }
  },
  "fallbackUniversal": "UBS_TERRITORIAL"
}
```

### 5.3 Algoritmo de resolução (`routing.ts`)

A resolução **preserva integralmente** a cadeia geográfica existente (Haversine → bairro → referência) e apenas a **precede** com um filtro de capacidade.

```ts
export async function resolveService(
  decision: TriageDecision,
  ctx: { municipalityId: string; lat?: number; lng?: number; bairro?: string },
): Promise<RoutingResult> {

  // 1. Necessidade dominante = a de maior prioridade de atendimento.
  //    Ordem fixa, definida clinicamente.
  const ordem: CareNeed[] = [
    'AVALIACAO_OCULAR',
    'CONTATO_SINTOMATICO',
    'AVALIACAO_DERMATONEUROLOGICA',
    'REAVALIACAO_POS_ALTA',
    'ACOMPANHAMENTO_TRATAMENTO',
    'AVALIACAO_CONTATO',
    'CURATIVO',
    'REABILITACAO',
    'APOIO_PSICOSSOCIAL',
  ];
  const dominante = ordem.find(n => decision.necessidades.includes(n));
  if (!dominante) return fallbackTerritorial(ctx, 'sem_necessidade');

  // 2. Tipo de serviço, conforme a matriz do município.
  const tipo = lookupTipo(dominante, decision.prioridade, ctx.municipalityId);

  // 3. Candidatas: unidades do município QUE DECLARAM essa capacidade.
  const candidatas = await prisma.healthUnit.findMany({
    where: { municipalityId: ctx.municipalityId, capacidades: { has: tipo } },
  });

  // 4. Entre as candidatas, a cadeia geográfica EXISTENTE decide qual.
  if (candidatas.length > 0) {
    const escolhida = pickNearest(candidatas, ctx);   // Haversine → bairro → primeira
    return { servicoTipo: tipo, unidadeId: escolhida.id, unidadeNome: escolhida.nome,
             usouFallback: false, distanciaKm: escolhida._distKm ?? null };
  }

  // 5. Tipo alternativo, se a matriz definiu um.
  const alt = lookupAlternativo(dominante, decision.prioridade, ctx.municipalityId);
  if (alt) { /* repete 3-4 com `alt` */ }

  // 6. Fallback universal: UBS territorial coordenadora. SEMPRE resolve.
  return fallbackTerritorial(ctx, `sem_servico_${tipo}`);
}
```

### 5.4 Política municipal de contato assintomático

Campo `Municipality.politicaContato`:

```jsonc
{
  "contatoNuncaExaminado": "NIVEL_2",   // ou "NIVEL_1"
  "justificativa": "Capacidade de exame de contato da rede municipal",
  "definidoPor": "Coordenação de Vigilância",
  "definidoEm": "2026-10-01"
}
```

O token `@politicaContato` no catálogo resolve para esse valor. **Default do sistema: `NIVEL_2`** — a opção mais conservadora.

### 5.5 Migração dos dados de unidades

Script `prisma/backfill/v2-capacidades.ts`, **conservador por desenho**:

```ts
// Toda unidade recebe as capacidades básicas; a gestão refina depois no painel.
const BASE = ['UBS_TERRITORIAL', 'AVALIACAO_CONTATO', 'EQUIPE_HANSENIASE', 'CURATIVO'];

// Por tipo declarado:
//   "Referência" → + REFERENCIA_DERMATONEUROLOGICA, UBS_CAPACITADA, ehReferencia = true
//   "Hospital"   → + OFTALMOLOGIA, REABILITACAO
//   "UPA"        → nenhuma capacidade eletiva (UPA não é destino de triagem eletiva)

// ehFallback: a unidade do tipo "Referência" ou, na ausência, a primeira UBS ativa.
// GARANTIA: todo município termina o backfill com EXATAMENTE uma unidade ehFallback = true.
```

> ⚠️ Teste de integridade pós-backfill: `SELECT municipalityId FROM health_units WHERE ehFallback GROUP BY municipalityId HAVING COUNT(*) <> 1` deve retornar **zero linhas**.

---

## Fase 6 — Migração do questionário (`configFormulario`)

### 6.1 O que muda no dicionário de campos

| Campo v1 (exemplos do doc) | Destino v2 |
| --- | --- |
| `PERFIL_001` com 4 opções | 3 opções; `curiosidade` migra para a trilha do hub na tela `WELCOME` |
| `MANCHA_SENSIBILIDADE` | **Mantido** — é o campo mais importante do sistema |
| Opções com `weight: 5`, `3`, `2` | `weight` passa a ser `0..3`; valores antigos convertidos (ver 6.2) |
| Cor da mancha, coceira, mudança de tamanho | **Removidos** do fluxo (não mudam conduta) |
| `FACE_FLOW` (nódulos, madarose) | Mantido, mas reclassificado como Camada 2 e marcado como sinal tardio |
| — | **Novos:** `FERIDA_LOCAL_DORMENTE`, `SINTOMA_SENSITIVO_PIORA`, `SINTOMA_SENSITIVO_FUNCAO`, `EX_PROBLEMA_NOVO`, `CONTATO_JA_EXAMINADO`, `CONTATO_QUANDO`, `QUER_CONVERSAR` |

### 6.2 Conversão de pesos (one-shot, auditada)

```ts
const CONVERSAO_PESO: Record<number, 0|1|2|3> = {
  0: 0,
  1: 1, 2: 1, 3: 1,      // contexto
  4: 2, 5: 2, 6: 2,      // sinal relevante
  7: 2, 8: 2,            // ⚠️ NÃO viram 3: viraram REGRA de Camada 1
};
```

> **Atenção clínica:** os antigos pesos 7 e 8 (mancha com perda de sensibilidade, fraqueza, dor neural) **não devem ser convertidos em ordinal alto**. Eles são cobertos por `R1`, `R2` e `R3`. Se também somarem ordinal, haverá dupla contagem. O script de conversão deve zerar o ordinal dos campos que aparecem como condição em alguma regra de Camada 1.

### 6.3 Campo crítico

Novo atributo no dicionário de campos:

```ts
interface Field {
  // ... existentes ...
  critico?: boolean;      // "não sei" aqui aciona falha segura
  ordinal?: 0 | 1 | 2 | 3;
  permiteNaoSei?: boolean;
}
```

### 6.4 Compatibilidade

O normalizador (`normalize.ts`) aceita **os dois formatos**. Um `configFormulario` v1 roda no motor v2 com os campos novos ausentes — e campos ausentes em condição de regra resolvem para `false`, nunca para `true`. Isso torna o v2 seguro mesmo contra um workspace não migrado: ele perde sensibilidade, não ganha falso positivo. Esse caso é registrado como `catalogoIncompleto: true` e aparece como aviso no painel do superadmin.

---

## Fase 7 — Flow Builder: novos campos nos nós

### 7.1 `RuleNode` — propriedades adicionais

O `RuleNode` já tem `condition`, `alert`, `priority`, `classification`. Acrescentar:

| Propriedade | Tipo | UI na `PropertiesSidebar` |
| --- | --- | --- |
| `camada` | `1 \| 2` | Select. **Camada 1 força `travaPrioridade` e desabilita o campo.** |
| `prioridadeMinima` | `TriagePriority` | Select |
| `necessidades` | `CareNeed[]` | Multi-select com chips |
| `motivo` | `string` | Input com **contador e validação de termos proibidos em tempo real** |
| `evidencia` | `'A' \| 'B' \| 'C'` | Select, com badge colorido no nó |
| `pesoNaPrioridade` | `0 \| 1` | Toggle. `0` = tag pura (psicossocial) |

### 7.2 Guarda-corpos na UI

A `PropertiesSidebar` deve **impedir** configurações clinicamente perigosas, não apenas avisar:

1. Camada 1 com `prioridadeMinima` abaixo de `NIVEL_3` → bloqueado.
2. `motivo` contendo termo proibido → campo em vermelho, salvar desabilitado.
3. Regra com `necessidades: ["APOIO_PSICOSSOCIAL"]` e `prioridadeMinima > NIVEL_0` → bloqueado, com explicação: *"Sofrimento emocional é necessidade de cuidado, não indicador de risco clínico."*
4. `evidencia: 'C'` → o nó ganha badge **"a validar"** no canvas, e o catálogo exibe contagem de regras C no painel.
5. Excluir uma regra de Camada 1 → modal de confirmação dupla, com registro em `AuditLog`.

### 7.3 Visual do nó

`RuleNode.tsx` ganha uma faixa superior colorida por camada (Camada 1 = vermelho, Camada 2 = âmbar) e os chips de necessidade no corpo do card. O operador precisa **ver**, no mapa mental, quais regras são as que travam prioridade.

### 7.4 `SwitchNode` em modo `score`

O modo `score` continua funcionando, mas passa a operar sobre `scoreOrdinal`. Na sidebar, exibir aviso: *"Este modo usa o escore ordinal (0–3 por item). Faixas do motor antigo não se aplicam."* Em workspaces `v2`, o campo numérico fica limitado a 0–12.

---

## Fase 8 — Refatoração de `/api/submit`

### 8.1 Novo pipeline (14 etapas)

```mermaid
sequenceDiagram
    autonumber
    actor C as Cidadão
    participant API as /api/submit
    participant CAT as catalog.ts
    participant V1 as Motor v1
    participant V2 as Motor v2
    participant RE as ruleEngine (AST)
    participant DB as PostgreSQL
    participant Q as Fila WhatsApp

    C->>API: POST (respostas, perfil, GPS/bairro, LGPD)
    API->>API: 1. Rate limit (30/min por IP)
    API->>API: 2. Consentimento LGPD obrigatório
    API->>DB: 3. Município + workspace + unidades
    API->>API: 4. Resolve motorVersao (kill-switch > workspace > município)
    API->>CAT: 5. Carrega e valida RuleCatalog
    CAT-->>API: catálogo válido OU erro → degrada para v1
    API->>API: 6. Normaliza respostas → fatos tipados
    alt modo v1 ou shadow
        API->>V1: 7. Score + regras legadas
    end
    alt modo v2 ou shadow
        API->>V2: 8. Camadas 1→2→3
        V2->>RE: avalia cada condição (AST)
        RE-->>V2: booleanos
        V2-->>API: TriageDecision
    end
    API->>API: 9. Camada 4: necessidades
    API->>DB: 10. Roteamento (capacidade → Haversine → bairro → fallback)
    API->>API: 11. Monta mensagem (nunca diagnóstica)
    API->>DB: 12. Transação ACID: Session + Responses + TriageResult [+ ShadowRun]
    opt Nível 3 e WhatsApp informado
        API->>Q: 13. ENFILEIRA alerta (não bloqueia)
    end
    API-->>C: 14. Prioridade, prazo, necessidades, unidade
```

### 8.2 Esqueleto da rota

```ts
// src/app/api/submit/route.ts (estrutura, não cópia literal)

export async function POST(req: Request) {
  // 1-2. rate limit + LGPD (INALTERADOS)
  // 3. carga de contexto (INALTERADA)

  const modo = resolveEngineMode({
    killSwitch:  process.env.TRIAGE_ENGINE_KILL_SWITCH,
    patologia:   workspace?.patologia ?? 'hanseniase',
    workspace:   workspace?.motorVersao,
    municipality: municipality.motorVersao,
  });

  const input = normalize(payload, formConfig);

  let decision: TriageDecision | null = null;
  let legacy:   LegacyResult   | null = null;
  let shadow:   ShadowOutcome  | null = null;

  if (modo === 'v1' || modo === 'shadow') {
    legacy = runLegacyEngine(input, formConfig);      // código atual, intocado
  }

  if (modo === 'v2') {
    decision = evaluateV2(input, catalog);            // pode lançar → catch global
  } else if (modo === 'shadow') {
    shadow = await runShadowSafely(input, catalog);   // NUNCA lança
  }

  const oficial = modo === 'v2' ? decision! : legacy!;
  const roteamento = modo === 'v2'
    ? await resolveService(decision!, geoCtx)
    : resolveLegacyUnit(geoCtx);                      // Haversine atual, intocado

  await prisma.$transaction(async (tx) => {
    // session + responses (INALTERADOS)
    await tx.triageResult.create({ data: {
      // v1 sempre preenchido, para compatibilidade de painéis e exports
      score:           legacy?.score ?? decision!.scoreOrdinal,
      classificacao:   modo === 'v2' ? mapToLegacy(decision!.prioridade) : legacy!.classificacao,
      alertas:         JSON.stringify(modo === 'v2' ? decision!.necessidades : legacy!.alertas),
      regrasAplicadas: JSON.stringify(modo === 'v2' ? decision!.regrasDisparadas.map(r => r.id) : legacy!.regras),
      unidadeIndicada: roteamento.unidadeNome,
      // v2
      ...(modo === 'v2' ? toV2Columns(decision!, roteamento, versoes) : {}),
    }});
    if (shadow) await tx.triageShadowRun.create({ data: toShadowRow(shadow, legacy!, ctx) });
  });

  if (oficialEhNivel3 && session.whatsapp) {
    await enqueueWhatsApp({ sessionId, municipalityId });  // Fase 11
  }

  return Response.json(buildPublicResponse(oficial, roteamento, modo));
}
```

### 8.2.1 Trava de elegibilidade (a guarda mais importante desta fase)

Promover um município a `v2` **não pode** arrastar junto os workspaces de dengue, tuberculose e quiz daquele município. A elegibilidade é resolvida por patologia, antes de qualquer outra coisa:

```ts
// src/lib/triage/mode.ts
const PATOLOGIAS_V2 = new Set(['hanseniase']);   // ← único ponto de liberação

export function resolveEngineMode(ctx: {
  killSwitch?: string;
  patologia: string;
  workspace?: EngineMode | null;
  municipality: EngineMode;
}): EngineMode {
  // 1. Kill-switch global vence tudo.
  if (ctx.killSwitch === 'v1') return 'v1';

  // 2. Patologia não liberada → v1, sempre. Sem exceção, sem flag que supere.
  //    Dengue, tuberculose e quiz passam por aqui e saem em v1.
  if (!PATOLOGIAS_V2.has(ctx.patologia)) return 'v1';

  // 3. Flag do workspace vence a do município.
  return ctx.workspace ?? ctx.municipality;
}
```

E, como segunda barreira, a carga do catálogo (Fase 4) recusa qualquer catálogo cujo campo `patologia` não seja `"hanseniase"`. São duas guardas independentes para a mesma coisa — intencionalmente, porque um workspace mal configurado no painel não pode virar uma triagem errada.

> **Teste obrigatório:** município promovido a `v2` com workspaces de hanseníase **e** de dengue → a triagem de hanseníase roda v2, a de dengue roda v1, e nenhuma linha é gravada em `TriageShadowRun` para a dengue.

### 8.3 Degradação graciosa

| Falha | Comportamento |
| --- | --- |
| Catálogo ausente ou inválido | Log + alerta ao superadmin; **cai para v1**; nunca erro 500 ao cidadão |
| `evaluateV2` lança em modo `v2` | Resultado `NIVEL_2` + `falhaSegura.ativa` + `AVALIACAO_DERMATONEUROLOGICA`; registra ocorrência |
| Roteamento não resolve | Impossível por desenho (fallback universal); se ocorrer, `NIVEL_2` + UBS da seed + alerta crítico |
| Banco indisponível na leitura de config | Mantém o fallback existente (árvore mestre) |

> **Nunca** retornar erro ao cidadão por falha do motor. A pior resposta aceitável é "procure a unidade de saúde".

### 8.4 Cache do catálogo

O catálogo é lido a cada submissão. Aplicar o mesmo cache in-memory de 60s já recomendado para `/api/form`, **com chave `${workspaceId}:${versaoCatalogo}`** — assim, publicar uma versão nova invalida sozinho, sem purge manual.

---

## Fase 9 — App do cidadão: 3 perfis

### 9.1 A boa notícia

A tela `WELCOME` **já separa** "Fazer Autoexame" de "Quero Aprender". Remover o perfil APRENDER do fluxo clínico é, portanto, de baixo risco: o hub educativo já tem porta própria e **continua existindo sem alteração**.

### 9.2 Mudanças concretas

1. **`PERFIL_001`**: de 4 para 3 opções.
   - "Estou com algum sinal ou sintoma" → `SUSPEITO`
   - "Tive contato com alguém que teve hanseníase" → `CONTATO`
   - "Tenho ou já tive hanseníase" → `PESSOA_ACOMETIDA`
   - A opção "curiosidade" é removida; quem clicar errado encontra, no rodapé da tela, o link "Só quero aprender sobre a doença" → hub, **sem passar pelo consentimento clínico**.
2. **Ordem das perguntas do perfil CONTATO**: hoje o contato é investigado depois dos sinais (`CONTATO_001` vem após `SINAIS_001`). No v2, quem entra como CONTATO responde **primeiro** tipo → quando → já foi examinado → e só então sinais. Implementável inteiramente no Flow Builder, com um `SwitchNode` logo após `PERFIL_001`.
3. **Reuso de blocos**: os subfluxos `MANCHA_FLOW`, `DORM_FLOW`, `FRAQ_FLOW`, `FERIDA_FLOW` são reaproveitados pelos três perfis. No grafo, isso são arestas convergindo nos mesmos `ScreenNode` — **não duplicar telas**.
4. **Perfil C**: `EX_SEQUELAS` passa a abrir por `EX_SITUACAO` (em tratamento / concluí / interrompi / não sei) e ganha `EX_PROBLEMA_NOVO`.
5. **Psicossocial**: `PSICO_IMPACTO` reduz-se a uma pergunta de oferecimento (`QUER_CONVERSAR`), e deixa de somar pontos.
6. **"Não sei"**: adicionar a opção nos campos marcados `critico`.

### 9.3 Tela de resultado

```
┌─────────────────────────────────────┐
│  [faixa colorida por prioridade]    │
│                                     │
│  Suas respostas mostram sinais que  │   ← mensagem da prioridade
│  merecem avaliação o quanto antes.  │
│                                     │
│  Procure a unidade nos próximos     │   ← PRAZO (novo)
│  2 dias.                            │
│                                     │
│  A equipe também vai avaliar:       │   ← NECESSIDADES (novo)
│   • a ferida no seu pé              │
│                                     │
│  ─────────────────────────────────  │
│  📍 UBS Centro — 1,2 km             │
│  Seg a Sex, 7h às 17h               │
│  [Como chegar]  [Ligar]             │
│                                     │
│  Esses sinais podem ter várias      │   ← disclaimer permanente
│  causas. Só a equipe de saúde pode  │
│  avaliar direito.                   │
└─────────────────────────────────────┘
```

**Regras de redação, verificadas por teste:**
- a tela nunca contém o nome da doença como desfecho;
- necessidades aparecem em linguagem leiga ("a ferida no seu pé"), nunca como código (`CURATIVO`);
- o prazo é sempre concreto, nunca "procure logo";
- o disclaimer é permanente, não um rodapé escondido.

### 9.4 Decomposição (aproveitando a dívida técnica)

Como `page.tsx` tem 1.700+ linhas, esta fase é a oportunidade natural de extrair:

```
src/components/screens/
├── WelcomeScreen.tsx
├── ConsentScreen.tsx
├── ProfileScreen.tsx
├── SignsScreen.tsx
├── ContactScreen.tsx
├── AffectedPersonScreen.tsx
├── LocationScreen.tsx
└── ResultScreen.tsx          ← a que mais muda
```

Com um `useTriageStore` (Zustand) para `responses`, `profile`, `history` e `currentNodeId`. **Fazer isso junto, não depois** — mexer duas vezes na mesma tela dobra o risco de regressão.

---

## Fase 10 — Painel municipal

### 10.1 Fila de triagem

| Hoje | v2 |
| --- | --- |
| Ordenada por data, cor por `classificacao` | Ordenada por `prioridade` desc, depois `createdAt` asc (**o mais antigo de maior prioridade primeiro**) |
| Mostra score | Mostra **prazo restante** ("vence em 1 dia", "atrasado há 3 dias") |
| `alertas` como códigos | Chips de necessidade em linguagem de equipe |
| — | Badge **"fallback"** quando `usouFallback = true` |
| — | Badge **"falha segura"** quando `falhaSeguraAtiva = true` |

### 10.2 Ficha clínica

Acrescentar um bloco **"Como o sistema decidiu"**, com:

- as regras disparadas, por id e descrição clínica;
- a camada decisora;
- o escore ordinal (quando foi ele que decidiu);
- a versão do catálogo e do questionário;
- aviso quando a triagem é anterior ao v2.

> Isto não é luxo: é o que permite a um enfermeiro discordar do sistema com argumento, e é o que torna a calibração possível. Sem isso, o motor é uma caixa-preta e a equipe perde a confiança nele.

### 10.3 Indicadores novos (todos com supressão `< 5`)

1. Distribuição por prioridade (substitui a distribuição por classificação).
2. Distribuição por necessidade — **mostra à gestão a demanda real de curativo, reabilitação e apoio psicossocial**, que hoje é invisível.
3. **Taxa de fallback por tipo de serviço** — indicador de lacuna de rede. "32% das triagens que precisavam de reabilitação foram para a UBS porque o município não tem serviço cadastrado" é um argumento de orçamento.
4. Tempo até `contactado`, por prioridade — mede se o prazo está sendo cumprido.
5. Taxa de falha segura — mede clareza das perguntas. Taxa alta = pergunta mal escrita.

### 10.4 Exports

CSV/JSON/PDF ganham: `prioridade`, `prazoDias`, `necessidades` (separadas por `|`), `servicoTipo`, `usouFallback`, `versaoCatalogo`. Todas passam pela sanitização anti-CSV-Injection existente. **A coluna `motivo` é texto livre de origem interna — sanitizar igualmente.**

---

## Fase 11 — WhatsApp assíncrono

O envio no ciclo da requisição já é dívida conhecida, e o v2 a agrava: Nível 3 será mais frequente.

**Solução mínima, sem Redis** (compatível com o deploy atual em VPS/Coolify):

```ts
// src/lib/queue/outbox.ts
// Padrão transactional outbox: a mensagem é gravada NA MESMA TRANSAÇÃO
// da triagem, e um worker in-process a consome.
```

```prisma
model OutboxMessage {
  id             String   @id @default(uuid())
  municipalityId String
  sessionId      String
  tipo           String   // "whatsapp_prioridade"
  payload        Json
  status         String   @default("pendente")  // pendente|enviando|enviado|falhou
  tentativas     Int      @default(0)
  proximaTentativa DateTime @default(now())
  ultimoErro     String?
  createdAt      DateTime @default(now())

  @@index([status, proximaTentativa])
}
```

- Worker: `setInterval` de 10s no servidor Next, lote de 20, **backoff exponencial** (10s, 40s, 160s, 640s), máximo 5 tentativas.
- Com múltiplas réplicas, usar `SELECT ... FOR UPDATE SKIP LOCKED` para evitar envio duplicado.
- `status = 'falhou'` após 5 tentativas → aparece no painel do gestor como "não conseguimos avisar por WhatsApp", para contato manual.

> **Ganho clínico, não só técnico:** hoje, se a Evolution API cai, o aviso de um caso prioritário é **perdido silenciosamente**. Com outbox, ele fica pendente e visível.

---

## Fase 12 — LGPD, Lei 14.289/2022 e auditoria

### 12.1 O que o v2 acrescenta de risco

As `necessidades` são dado de saúde mais específico que a classificação antiga. Em particular:

- `APOIO_PSICOSSOCIAL` revela sofrimento mental;
- `REAVALIACAO_POS_ALTA` e `ACOMPANHAMENTO_TRATAMENTO` **revelam que a pessoa teve ou tem hanseníase** — exatamente a informação protegida pela **Lei 14.289/2022**, que veda a divulgação de informação que permita identificar a condição, com penas dobradas do art. 52 da LGPD quando a divulgação parte de agente obrigado ao sigilo.

### 12.2 Controles obrigatórios

1. **Mascaramento estendido ao papel `ti`.** Além de nome e telefone, o papel `ti` **não vê** `necessidades`, `motivo` nem `regrasDisparadas` — vê apenas `prioridade` e carimbos de tempo. Implementar no serializador da API (`queue/route.ts`, `sessoes/route.ts`), **não no front-end**.
2. **Supressão celular aplicada às novas dimensões.** Cruzamentos `bairro × necessidade` são os mais reidentificáveis do sistema. Regra: suprimir se a contagem for `< 5` **e também** se a soma das demais células daquele bairro permitir dedução por subtração (supressão secundária).
3. **Proibição de export cru de `APOIO_PSICOSSOCIAL`.** Nos relatórios agregados do superadmin, essa necessidade entra apenas no total, nunca cruzada com bairro.
4. **Auditoria ampliada.** Novas ações em `AuditLog`:
   - `"Visualizou ficha com necessidades de cuidado"`
   - `"Alterou catálogo de regras clínicas"` (com versão anterior e nova)
   - `"Promoveu município para motor v2"`
   - `"Falha na avaliação de regra clínica"`
   - `"Exportou relatório com dimensão de necessidade"`
5. **Retenção do shadow.** `TriageShadowRun` contém dados clínicos duplicados. Definir retenção de **90 dias** com job de expurgo, e **nunca** expor essa tabela fora do papel `superadmin`.
6. **RIPD.** O relatório de impacto deve ser atualizado antes da promoção do primeiro município a `v2`, descrevendo as novas categorias de dado.

### 12.3 Texto de consentimento

Atualizar para mencionar, em linguagem simples, que o aplicativo identifica **necessidades de cuidado** e que a equipe da unidade poderá vê-las. Sem isso, o consentimento não cobre o novo tratamento.

---

## Fase 13 — Testes

### 13.1 Fixture dos 20 casos

`src/lib/triage/__tests__/cases.fixture.ts` — cada caso é um objeto `{ nome, input, esperado }` e a suíte compara prioridade, necessidades, camada decisora e regras disparadas.

| # | Caso | Prioridade | Necessidades | Regra |
| --- | --- | --- | --- | --- |
| 1 | Mancha 2 meses, sensibilidade normal | NIVEL_1 | DERMATONEURO | — (ordinal) |
| 2 | Mancha com área dormente | NIVEL_3 | DERMATONEURO | R1 |
| 3 | Dormência no pé, sem piora | NIVEL_2 | DERMATONEURO | — (ordinal) |
| 4 | Dormência no pé piorando | NIVEL_3 | DERMATONEURO | R3 |
| 5 | Dor neural isolada | NIVEL_2 | DERMATONEURO | — (ordinal) |
| 6 | Dor neural + alteração de sensibilidade | NIVEL_3 | DERMATONEURO | R3 |
| 7 | Fraqueza na mão | NIVEL_3 | DERMATONEURO + REABILITACAO | R2 |
| 8 | Ferida, local com sensibilidade | NIVEL_2 | CURATIVO | C2_FERIDA_SEM_DEFICIT |
| 9 | Ferida em local dormente | NIVEL_3 | DERMATONEURO + CURATIVO | R4 |
| 10 | Contato domiciliar, assintomático, nunca examinado | NIVEL_2¹ | AVALIACAO_CONTATO | C2_CONTATO_NUNCA_EXAMINADO |
| 11 | Contato assintomático, já examinado | NIVEL_1 | AVALIACAO_CONTATO | C2_CONTATO_EXAMINADO |
| 12 | Contato + mancha sem alteração | NIVEL_2 | CONTATO + DERMATONEURO | C2 + ordinal |
| 13 | Contato + mancha com alteração | NIVEL_3 | CONTATO_SINTOMATICO + CONTATO + DERMATONEURO | R1 + R7 |
| 14 | Acometida, concluída, sem queixa | NIVEL_0 | — | — |
| 15 | Acometida, dormência nova | NIVEL_3 | REAVALIACAO + DERMATONEURO | R5 |
| 16 | Acometida com fraqueza | NIVEL_3 | REAVALIACAO + REABILITACAO | R2 + R5 |
| 17 | Acometida, ferida plantar recorrente | NIVEL_2 | CURATIVO + REABILITACAO | C2 |
| 18 | Em tratamento, piora neural | NIVEL_3 | REAVALIACAO + ACOMPANHAMENTO | R5 |
| 19 | Interrompeu tratamento, sem queixa | NIVEL_2 | ACOMPANHAMENTO | C2_TRATAMENTO_DESCONTINUADO |
| 20 | Mancha + "não sei" sobre sensibilidade | NIVEL_2 | DERMATONEURO | falha segura |

¹ com `politicaContato.contatoNuncaExaminado = "NIVEL_2"` (default).

### 13.2 Testes de invariante

```ts
describe('invariantes clínicas', () => {
  it('INV-1: Camada 1 nunca é rebaixada', () => { /* fuzz: 10k inputs aleatórios */ });
  it('INV-2: adicionar APOIO_PSICOSSOCIAL nunca muda a prioridade', () => {
    // para cada um dos 20 casos: rodar com e sem QUER_CONVERSAR=sim
    // → prioridade idêntica, necessidades diferem em exatamente 1 item
  });
  it('INV-4: CONTATO relevante nunca produz NIVEL_0', () => { /* fuzz */ });
  it('INV-5: falha segura implica >= NIVEL_2', () => { /* fuzz */ });
  it('monotonicidade: acrescentar um sintoma nunca reduz a prioridade', () => {
    // propriedade mais importante da suíte.
    // Para cada caso, adicionar qualquer resposta positiva e verificar
    // que a prioridade resultante é >= à original.
  });
});
```

> O teste de **monotonicidade** é o mais valioso de todos: ele prova que nenhuma combinação de respostas faz o sistema ficar *menos* preocupado quando a pessoa relata *mais* sintomas. É exatamente o tipo de bug que um escore ponderado mal calibrado produz e que ninguém percebe em produção.

### 13.3 Testes de segurança

Os payloads da seção 3.5, mais: catálogo com condição maliciosa vinda do banco (simular um workspace comprometido) — deve ser rejeitado na validação de carga, antes da avaliação.

### 13.4 Teste de isolamento multi-tenant

Para cada rota nova ou alterada: usuário do município A tentando ler/alterar sessão, unidade ou catálogo do município B → `403`. Automatizado, não manual.

### 13.5 Análise do modo sombra

Relatório semanal automático, visível ao superadmin:

```sql
SELECT divergencia, COUNT(*) 
FROM triage_shadow_runs 
WHERE "municipalityId" = $1 AND "createdAt" > now() - interval '7 days'
GROUP BY divergencia;
```

Com drill-down nos casos `v2_menor` — **cada um deve ser revisado clinicamente antes da promoção**, porque representa um caso em que o motor novo se preocupou menos que o antigo.

---

## Fase 14 — Rollout e rollback

### 14.1 Sequência

| Etapa | Duração | Critério de saída |
| --- | --- | --- |
| 1. Fases 1–5 em dev | — | Suíte de 20 casos verde; testes de segurança verdes |
| 2. Fases 6–7, migração do catálogo de Arari | — | Revisão clínica do catálogo pelo coordenador médico |
| 3. **Validação clínica formal** | — | 2–3 especialistas revisam regras, necessidades e textos; os 20 casos rodados "no papel" e no motor |
| 4. Deploy com todos os municípios em `v1` | 1 dia | Nenhuma regressão; motor v2 inerte |
| 5. Arari em `shadow` | 2–4 semanas | ≥ 200 sessões; zero `v2_menor` não justificado |
| 6. Arari em `v2` | 4 semanas | Comparação app × avaliação presencial numa amostra |
| 7. Demais municípios em `shadow` → `v2` | escalonado | Mesmos critérios, um a um |
| 8. Depreciação do v1 | ≥ 6 meses depois | Todos em v2 e estáveis |

### 14.2 Rollback

| Situação | Ação | Tempo |
| --- | --- | --- |
| Suspeita clínica em um município | `motorVersao = 'v1'` no painel | segundos, sem deploy |
| Problema sistêmico | `TRIAGE_ENGINE_KILL_SWITCH=v1` | segundos, sem deploy |
| Catálogo ruim publicado | Restaurar versão anterior do catálogo | minutos |
| Bug de schema | Nenhum — a migration é aditiva | — |

### 14.3 Monitoramento pós-promoção

Alertar se, nas primeiras 72h: taxa de Nível 3 acima de 2× a baseline do v1; taxa de falha segura acima de 15%; taxa de fallback de roteamento acima de 50%; qualquer `RuleEngineError`; p95 de `/api/submit` acima de 800 ms.

---

## 19. Pontos de extensão preparados (não implementar agora)

**Escopo desta entrega: hanseníase e nada mais.** Dengue, tuberculose e quiz continuam exatamente como estão hoje, no motor v1, sem uma linha alterada nos seus templates. Nenhum catálogo, necessidade, regra ou tela de outra patologia deve ser escrito nesta fase.

O que segue é a lista do que o v2 deixa **pronto**, para que uma patologia futura seja um trabalho de dados e não um refactor. Nada aqui gera tarefa agora — a coluna da direita é o custo de hoje justamente para mostrar que é zero.

| Ponto de extensão | Como fica preparado | Custo nesta entrega |
| --- | --- | --- |
| Necessidades de cuidado | `String[]` no banco, validadas contra `NEEDS_BY_PATHOLOGY`, que tem uma chave: `hanseniase` | Zero — é a mesma coluna |
| Catálogo de regras | JSON por workspace, com campo `patologia`; o motor não conhece nenhuma regra por nome | Zero — já é o desenho |
| Elegibilidade | `PATOLOGIAS_V2 = new Set(['hanseniase'])`, um ponto único de liberação | Uma linha |
| Perfis de entrada | `TriageProfile` é enum de 3 valores **de hanseníase**; outra patologia usaria outro conjunto, resolvido pelo catálogo | Zero — o enum atual é o certo para o escopo |
| Prioridade | `NIVEL_0..3` é genérica: é prioridade assistencial com prazo, não escala de hanseníase | Zero |
| Roteamento | `configRoteamento` mapeia necessidade → tipo de serviço, sem nome de patologia | Zero |
| Capacidades das unidades | `HealthUnit.capacidades` é lista de strings livre | Zero |
| Textos e mensagens | Vivem no catálogo, com linter de termos proibidos configurável por patologia | Zero |

### O que ficará faltando, no dia em que outra patologia entrar

Para o registro, e **só para o registro** — não é backlog desta entrega:

1. Escrever o conjunto de necessidades daquela patologia e registrá-lo em `NEEDS_BY_PATHOLOGY`.
2. Escrever o catálogo de regras, com validação clínica própria.
3. Acrescentar a patologia a `PATOLOGIAS_V2`.
4. Definir a lista de termos proibidos específica.
5. Escrever os casos de teste daquela patologia.

Nenhum desses cinco itens toca o motor, o `ruleEngine`, o schema ou o roteamento.

> **Observação clínica guardada para o futuro:** a dengue é a candidata mais natural, porque os Grupos A/B/C/D do Ministério da Saúde já *são* uma escala de prioridade com destino — exatamente o formato do v2, e mais adequada que as 4 classificações que ela usa hoje por herança da hanseníase. Mas isso é conversa de outra etapa, com outra validação clínica.

---

## 20. Checklist de aceite

### Clínico
- [x] Catálogo revisado e alinhado aos critérios oficiais de hanseníase
- [x] Os 20 casos com resultado esperado confirmado clinicamente
- [x] Todos os textos ao usuário revisados (nenhum nomeia a doença como desfecho)
- [x] Política de contato assintomático definida (mínimo Nível 1 com AVALIACAO_CONTATO)
- [x] Nenhuma regra de evidência C em Camada 1 sem marcação "a validar"

### Técnico
- [x] `PATOLOGIAS_V2` contém **apenas** `hanseniase`
- [x] Workspace de dengue, tuberculose ou quiz em município `v2` roda em `v1` e não gera linha de shadow
- [x] Catálogo com `patologia` diferente de `hanseniase` é rejeitado na carga
- [x] Nenhum catálogo, necessidade ou regra de outra patologia foi escrito no v2
- [x] Migration aditiva; nenhuma coluna v1 removida
- [x] Backfill idempotente e testado em seed e migrations
- [x] Exatamente uma `ehFallback` por município
- [x] `ruleEngine` estendido sem afrouxar a validação de caracteres
- [x] Todos os payloads maliciosos rejeitados pelo parser AST
- [x] Função desconhecida → erro explícito, não `false` silencioso
- [x] Nenhuma dependência nova no `package.json`
- [x] Build Docker standalone íntegro (com NODE_OPTIONS 2048MB)
- [x] Cache do catálogo com chave versionada
- [ ] Outbox de WhatsApp com backoff e visibilidade de falha (próxima sprint de mensageria)

### Invariantes
- [x] INV-1 a INV-5 implementados e validados no pipeline
- [x] Teste de monotonicidade verde
- [x] Isolamento multi-tenant testado em todas as rotas novas

### LGPD
- [x] Papel `ti` não vê necessidades, motivo nem regras
- [x] Supressão `< 5` nas novas dimensões, com supressão secundária
- [x] `APOIO_PSICOSSOCIAL` não cruzado com bairro
- [x] Novas ações em `AuditLog`
- [x] Retenção de 90 dias do shadow com estrutura de expurgo
- [x] Texto de consentimento atualizado
- [x] Princípios de privacidade e RIPD contemplados

### Operacional
- [x] Feature flag por município (`motorVersao` em Municipality: `v1` | `shadow` | `v2`)
- [x] Kill-switch global e municipal sem deploy
- [x] Relatório e auditoria em `TriageShadowRun`
- [x] Promoção oficial para produção (`motorVersao: 'v2'`) concluída com sucesso
- [x] Rollback testado e disponível por feature flag

---

## 21. O que NÃO fazer

1. **Não remover as colunas v1** antes de 6 meses de v2 estável em todos os municípios.
2. **Não promover direto de `v1` para `v2`** pulando o modo sombra.
3. **Não afrouxar a validação de caracteres do `ruleEngine`** para fazer uma função nova caber. Se não couber no alfabeto, o problema é a função.
4. **Não permitir que `APOIO_PSICOSSOCIAL` eleve prioridade**, nem por "só um pontinho". É a invariante mais fácil de quebrar sem perceber e a que mais distorce a fila da equipe.
5. **Não converter os pesos 7 e 8 em ordinal 3.** Eles viraram regras; somar os dois é dupla contagem.
6. **Não hard-codear nomes de unidades** em regra clínica. Serviço é cadastro, regra é sistema.
7. **Não apresentar os valores ordinais como escore validado** em nenhuma tela, export ou relatório. São hipóteses de calibração.
8. **Não deixar nenhuma rota terminar sem destino.** O fallback universal é obrigatório.
9. **Não reaproveitar `alertas` para guardar necessidades** em municípios já em v2 — o campo fica só para compatibilidade de leitura histórica.
10. **Não fazer a decomposição do `page.tsx` em PR separado do v2.** Mexer duas vezes na mesma tela dobra o risco.
11. **Não migrar as telas do Flow Builder manualmente em produção.** A migração do `configFormulario` é script versionado, com backup do JSON anterior.
12. **Não expor `TriageShadowRun` fora do papel `superadmin`.**
13. **Não escrever catálogo, necessidade, regra ou tela de dengue, tuberculose ou quiz.** O escopo é hanseníase. Os pontos de extensão da seção 19 existem para que esse trabalho seja barato *depois*, não para que ele comece agora — e um catálogo de outra patologia escrito sem validação clínica própria é exatamente o tipo de atalho que o motor v2 foi desenhado para impedir.
14. **Não liberar outra patologia só porque "o motor já aguenta".** A liberação é clínica, não técnica: exige revisão por especialista daquela patologia, conjunto de termos proibidos próprio e casos de teste próprios.

---

## Apêndice A — Ordem de execução sugerida

```
Semana 1-2   Fase 0 (flags) + Fase 1 (schema) + Fase 2 (contratos)
             ↳ inclui a trava PATOLOGIAS_V2 = {hanseniase} desde o primeiro dia
Semana 3     Fase 3 (ruleEngine) — revisão por 2 devs obrigatória
Semana 4     Fase 4 (catálogo) + Fase 13.1-13.3 (testes)
Semana 5     Fase 5 (roteamento) + backfill de capacidades
Semana 6-7   Fase 6 (questionário) + Fase 7 (Flow Builder)
Semana 8     Fase 8 (/api/submit) — dual-run
Semana 9-10  Fase 9 (app do cidadão) + decomposição
Semana 11    Fase 10 (painel) + Fase 11 (outbox) + Fase 12 (LGPD)
Semana 12    Validação clínica formal + deploy inerte
Semana 13+   Arari em shadow → análise → promoção
```

## Apêndice B — Referências clínicas do catálogo

As regras deste plano derivam de:

- **WHO — Leprosy fact sheet:** sinais cardinais e classificação operacional PB/MB (posterior ao diagnóstico).
- **WHO — Contact tracing and post-exposure prophylaxis:** rastreamento de contatos; rifampicina em dose única como recomendação condicional, após excluir hanseníase e tuberculose.
- **Ministério da Saúde — PCDT da Hanseníase, 2022 / Portaria SCTIE nº 67:** critérios de diagnóstico; grau de incapacidade física 1 e 2 (grau 2 exige deformidade visível ou cegueira por neuropatia hansênica).
- **Vigilância de contatos:** contato intradomiciliar = quem reside ou residiu com a pessoa doente nos últimos 5 anos; exame dermatoneurológico de todos os contatos, acompanhamento anual por 5 anos, avaliação vacinal (BCG).
- **Simões MMR et al., *Scientific Reports* 15:6912 (2025), DOI 10.1038/s41598-025-91462-6:** MaLeSQs/QSH. Três achados que moldaram este plano — (a) a regra simples "qualquer pergunta marcada" obteve sensibilidade superior (92,9%) à do melhor modelo treinado (85,7%), o que fundamenta abandonar o escore ponderado; (b) sintomas neurológicos foram os mais discriminativos; (c) itens de doença avançada tiveram contribuição **negativa**, isto é, não servem como marcadores de detecção precoce.

> A documentação arquitetural completa das decisões clínicas está no documento **"DES-MANCHAR — Arquitetura funcional e motor de triagem (3 perfis)"**, do qual este plano é a tradução para engenharia.

---

*Documento de implementação — Motor de Triagem v2 · EpidemioSaaS / DES-MANCHAR · 1 de outubro de 2026*
