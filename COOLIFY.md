# 🚀 Guia de Deploy no Coolify — EpidemioSaaS

Este documento contém todas as instruções para o deploy do **EpidemioSaaS** no **Coolify**.

---

## ⚡ 1. Modo Recomendado: All-in-One (Banco Embutido no Mesmo Docker)

Para facilitar a vida e não precisar de configurações extras no Coolify, a imagem Docker do **EpidemioSaaS** já possui o **PostgreSQL embutido nativamente**:

- Quando o container inicia, ele automaticamente:
  1. Inicializa o cluster PostgreSQL interno (`epidemiosaas-db`).
  2. Cria o banco `epidemiosaas` em `127.0.0.1:5432`.
  3. Roda o `prisma db push` para criar todas as tabelas.
  4. Executa o **seed automático** (cadastrando o SuperAdmin e o Município de Arari).
  5. Inicia o servidor Next.js na porta **3000**.
- **Persistência garantida:** A pasta `/var/lib/postgresql/data` está mapeada como `VOLUME` no Dockerfile, mantendo todos os cadastros e triagens salvos permanentemente mesmo após novos deploys.

### Como usar no Coolify:
1. No seu recurso no Coolify, mantenha o **Build Pack** como **Dockerfile**.
2. No campo **Domains** (FQDN) do recurso, informe **obrigatoriamente o subdomínio completo**:
   - Exemplo: `https://epidemiosaas.seudominio.com`
   - ⚠️ **ATENÇÃO CRÍTICA**: Nunca deixe o campo de domínio vazio, nunca use curingas como `*` ou apenas o domínio raiz se você tiver outros subdomínios, e nunca use apenas `/`. No Coolify/Traefik, um domínio mal formatado ou ausente gera uma regra padrão `PathPrefix('/')`, que sequestra todo o tráfego HTTP/HTTPS de todos os outros containers do servidor.
3. No campo **Port**, coloque apenas `3000`.
4. Na aba **Environment Variables**, configure:
   ```env
   JWT_SECRET="epidemiosaas-super-secret-jwt-producao-2026"
   NEXT_PUBLIC_API_URL="https://epidemiosaas.clickupbot.com"
   PORT=3000
   NODE_ENV="production"
   ```
   *(Não é necessário informar `DATABASE_URL`, o sistema usa o Postgres embutido automaticamente!)*
5. Clique em **Redeploy**.

---

## 📦 2. Modo Alternativo: Docker Compose (App + Postgres em Containers Separados no Mesmo Stack)

Se você preferir rodar via Docker Compose:
1. No Coolify, mude o **Build Pack** para **Docker Compose**.
2. O arquivo [docker-compose.yml](docker-compose.yml) do repositório já gerencia ambos os serviços (`app` e `epidemiosaas-db`) juntos na mesma rede interna com volume persistente.

---

## 👤 3. Acessos Iniciais Padrão (Criados Automaticamente)

| Painel | URL | E-mail | Senha Padrão |
| :--- | :--- | :--- | :--- |
| **SuperAdmin** | `/admin` | `superadmin@epidemiosaas.com.br` | `Admin@123` |
| **Gestor Municipal** | `/municipio` | `gestor@arari.ma.gov.br` | `Gestor@123` |
| **Paciente / Cidadão** | `/arari` | *Acesso público sem login* | — |

> ⚠️ **Importante**: No primeiro login, acesse e altere a senha dos usuários para garantir a segurança da instalação.
