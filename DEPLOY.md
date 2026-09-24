# 🚀 DES-MANCHAR — Guia de Deploy Docker

## Arquitetura

```
[Servidor Linux VPS]
┌─────────────────────────────────┐
│   Nginx (opcional, porta 80)    │
│            ↓                    │
│   Docker Container: app         │
│   Next.js standalone (porta 3000)│
│            ↓                    │
│   PostgreSQL externo no VPS      │
│   (172.17.0.1:5432)             │
└─────────────────────────────────┘
```

---

## Pré-requisitos no Servidor Linux

```bash
# Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Docker Compose
sudo apt-get install docker-compose-plugin
```

---

## 1. Clonar o Projeto

```bash
git clone <seu-repositorio> /opt/des-manchar
cd /opt/des-manchar
```

---

## 2. Configurar Variáveis de Produção

```bash
# Copie o arquivo de exemplo
cp .env.production .env.production.local

# Edite com seus valores reais
nano .env.production.local
```

**Variáveis obrigatórias:**
```
DATABASE_URL="postgresql://usuario:senha@172.17.0.1:5432/EpidemioSaaS?schema=public"
JWT_SECRET="seu-segredo-longo-e-aleatorio-aqui"
NEXT_PUBLIC_API_URL=http://SEU_IP_OU_DOMINIO:3000
```

---

## 3. Configurar o Banco de Dados PostgreSQL

Antes de subir o app, crie o banco no PostgreSQL externo:

```bash
# Conectar ao PostgreSQL no VPS
psql -U postgres -h localhost

# Criar banco
CREATE DATABASE "EpidemioSaaS";
\q
```

---

## 4. Build e Deploy

```bash
# Build da imagem
docker compose build

# Subir o container
docker compose up -d

# Ver logs
docker compose logs -f app
```

---

## 5. Aplicar Migrations do Prisma

Na primeira execução o container já aplica as migrations automaticamente.
Para rodar manualmente:

```bash
docker compose exec app npx prisma migrate deploy
```

---

## 6. Popular o Banco com Dados Iniciais (Seed)

```bash
docker compose exec app npx prisma db seed
```

---

## 7. Verificar Saúde do App

```bash
# Health check
curl http://localhost:3000/api/health

# Deve retornar:
# {"status":"ok","service":"des-manchar","timestamp":"..."}
```

---

## Comandos Úteis

```bash
# Reiniciar o app
docker compose restart app

# Parar tudo
docker compose down

# Ver logs em tempo real
docker compose logs -f

# Entrar no container
docker compose exec app sh

# Atualizar (após novo deploy)
git pull
docker compose build
docker compose up -d
```

---

## Configuração Nginx (Opcional, para porta 80/443)

```nginx
server {
    listen 80;
    server_name seu-dominio.gov.br;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Estrutura de Arquivos Docker

| Arquivo | Função |
|---|---|
| `Dockerfile` | Build multi-stage da imagem Next.js standalone |
| `docker-compose.yml` | Orquestra apenas o container do app |
| `.env.production` | Template de variáveis de produção |
| `.dockerignore` | Exclui arquivos desnecessários do build |

---

## Segurança em Produção

- [ ] Trocar `JWT_SECRET` por valor aleatório longo (ex: `openssl rand -hex 64`)
- [ ] Usar HTTPS com Let's Encrypt (Certbot + Nginx)
- [ ] Configurar firewall (ufw): só portas 22, 80, 443 abertas ao público
- [ ] Porta 3000 só acessível internamente (Nginx faz o proxy)
- [ ] Backups regulares do banco PostgreSQL
