# 🚀 Guia de Deploy no Coolify — EpidemioSaaS

Este documento contém todas as instruções necessárias para realizar o deploy do **EpidemioSaaS** utilizando o **Coolify** de forma automatizada, segura e sem erros.

---

## 📋 1. Como o Coolify Executa a Aplicação

O projeto está configurado com um **`Dockerfile` multi-stage otimizado** que utiliza o modo `standalone` do Next.js 14 e executa automaticamente as migrações/sincronizações do banco de dados na inicialização do container:

```dockerfile
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && node server.js"]
```

Isso significa que, assim que o container sobe no Coolify, as tabelas do PostgreSQL são criadas/atualizadas automaticamente.

---

## ⚙️ 2. Passo a Passo no Painel do Coolify

### 1. Criar o Banco de Dados PostgreSQL (se ainda não tiver)
1. No Coolify, vá em **Projects** $\to$ Seu Ambiente $\to$ **+ New Resource**.
2. Escolha **PostgreSQL**.
3. Defina o nome do banco como `EpidemioSaaS`.
4. Copie a string interna de conexão (`Internal Connection String` ou `DATABASE_URL`).

### 2. Criar a Aplicação Next.js
1. Vá em **+ New Resource** $\to$ **Public Repository** ou **Private Repository (GitHub/GitLab)**.
2. Informe o repositório do projeto.
3. No campo **Build Pack**, selecione **Dockerfile**.
4. Defina a porta de escuta da aplicação (**Port**):
   - **`3000`** *(O Next.js standalone roda nativamente na porta 3000)*.

---

## 🔑 3. Variáveis de Ambiente no Coolify

Na aba **Environment Variables** da sua aplicação no Coolify, configure as seguintes chaves:

```env
# Banco de dados PostgreSQL
DATABASE_URL="postgresql://postgres:SUA_SENHA@postgres:5432/EpidemioSaaS?schema=public"

# Segurança JWT (Gere uma chave longa e aleatória)
JWT_SECRET="epidemiosaas-super-secret-jwt-producao-2026"

# Modo Coolify (Permite acesso aos painéis /admin e /municipio pelo proxy reverso do Coolify)
COOLIFY="true"
DISABLE_PORT_ROUTING="true"

# URL pública do sistema (o domínio que você configurou no Coolify)
NEXT_PUBLIC_API_URL="https://saude.seudominio.gov.br"

# Node / Next.js
NODE_ENV="production"
PORT=3000
NEXT_TELEMETRY_DISABLED=1

# ============================================================
# Integração WhatsApp (Evolution API — Opcional)
# ============================================================
WHATSAPP_ENABLED="false"
WHATSAPP_PROVIDER="evolution"
EVOLUTION_API_URL="https://api.seudominio-evolution.com"
EVOLUTION_API_KEY="SUA_APIKEY_DO_EVOLUTION"
EVOLUTION_INSTANCE="desmanchar"

# ============================================================
# Envio de E-mails / Esqueci minha Senha (SMTP — Opcional)
# ============================================================
SMTP_HOST="smtp.seudominio.com.br"
SMTP_PORT=587
SMTP_USER="no-reply@seudominio.com.br"
SMTP_PASS="sua_senha_smtp"
```

---

## 👤 4. Acessos Iniciais Padrão (Seed)

Para popular o banco na primeira execução com o município de Arari, unidades de saúde modelo e usuários administradores:

No terminal do container no Coolify (aba **Terminal** da aplicação):
```bash
npx prisma db seed
```

Após rodar o seed, os seguintes usuários estarão prontos para uso:

| Painel | URL | E-mail | Senha Padrão |
| :--- | :--- | :--- | :--- |
| **SuperAdmin** | `/admin` | `superadmin@epidemiosaas.com.br` | `Admin@123` |
| **Gestor Municipal** | `/municipio` | `gestor@arari.ma.gov.br` | `Gestor@123` |
| **Paciente / Cidadão** | `/arari` | *Acesso público sem login* | — |

> ⚠️ **Importante**: No primeiro login, acesse e altere a senha dos usuários para garantir a segurança da instalação.

---

## 📲 5. Como Ligar a Evolution API (WhatsApp)

O projeto já possui o serviço [src/lib/whatsapp.ts](file:///c:/Users/Leandro/Documents/Projetos/sites/COM%20TIO%20LEO/EpidemioSaaS/src/lib/whatsapp.ts) pronto. Para ativá-lo:

1. No Coolify, altere a variável `WHATSAPP_ENABLED` para `"true"`.
2. Aponte `EVOLUTION_API_URL` para a URL da sua Evolution API que já está rodando no servidor.
3. Preencha `EVOLUTION_API_KEY` e o nome da instância (`EVOLUTION_INSTANCE`).
4. Quando um paciente preencher o autoexame com número de WhatsApp e tiver resultado prioritário, a mensagem de alerta clínico será disparada automaticamente pela sua Evolution API via background job sem travar a navegação do paciente.
