# 📘 Guia de Resolução e Prevenção: Conflito de Proxy e Cache (aaPanel + Coolify)

Este documento registra a anatomia completa do incidente ocorrido no servidor, o diagnóstico técnico detalhado, os comandos de recuperação imediata e todas as blindagens aplicadas no **EpidemioSaaS** para que o problema nunca mais se repita.

---

## 🧭 1. Resumo do Incidente

### O Sintoma
Ao subir o projeto **EpidemioSaaS (Des-Manchar)** no Coolify, todos os demais projetos hospedados na VPS (como `safyra-bastos.clickupbot.com`, `mentemilionaria.clickupbot.com`, `matracacriativa.com`, etc.), em containers Docker e domínios independentes, passaram a abrir a página do **Des-Manchar** para qualquer pessoa na internet (inclusive no 4G, aba anônima e outros dispositivos). Mesmo após apagar a aplicação do Coolify, os sites continuavam exibindo a tela do Des-Manchar.

---

## 🔬 2. A Causa Raiz Revelada (Anatomia do Servidor)

O servidor possui uma arquitetura híbrida de **Coexistência entre aaPanel e Coolify**:

1. **Portas Públicas 80 e 443 do Linux:**
   - Pertencem ao **Nginx nativo do aaPanel** (`/www/server/nginx/sbin/nginx`).
   - O proxy do Coolify (Traefik) roda na porta interna **4443**.
2. **Roteamento por Wildcard:**
   - No Nginx do aaPanel, há regras como `/www/server/panel/vhost/nginx/wildcard.clickupbot.com.conf` que fazem:
     ```nginx
     proxy_pass https://127.0.0.1:4443;
     ```
   - Ou seja: qualquer subdomínio que não possua um arquivo de configuração individual no aaPanel é repassado para a porta 4443 do Coolify.
3. **O Sequestro pelo Proxy Cache do aaPanel:**
   - O Nginx do aaPanel estava com o módulo de cache ativo (`nginx: cache manager process`).
   - Como o Next.js padrão não emitia cabeçalhos restritivos de cache para proxies intermediários, na primeira requisição o Nginx **gravou o HTML e os scripts do Des-Manchar no disco de cache** (`/www/server/nginx/proxy_cache_dir`).
   - Por ser uma regra coringa (`wildcard`), o Nginx passou a entregar esse arquivo salvo em disco para **todas as requisições de navegadores**, mesmo com o container do EpidemioSaaS já deletado do Docker.

---

## 🛠️ 3. Comandos de Investigação e Diagnóstico Rápido

Caso ocorra qualquer comportamento semelhante no futuro, utilize estes comandos de **leitura** (inofensivos) para diagnosticar em menos de 1 minuto:

### Passo A: Ver quem está escutando nas portas web
```bash
ss -tulpn | grep -E ':(80|443|3000|4443)\s'
```
*Se a porta 80/443 for do processo `/www/server/nginx`, quem recebe o tráfego de entrada é o aaPanel.*

### Passo B: Testar diretamente o Traefik do Coolify (sem passar pelo cache do aaPanel)
```bash
curl -k -s -H "Host: seudominio.clickupbot.com" https://127.0.0.1:4443 | head -n 30
```
*Se a resposta aqui for o site correto (ex: `Safyra`, `Mente Milionária`, etc.), o problema é **100% cache do Nginx do aaPanel**.*

### Passo C: Testar o que o Nginx do aaPanel está entregando
```bash
curl -ILs https://seudominio.clickupbot.com | head -n 30
```
*Se houver cabeçalhos como `X-Cache: HIT`, `ETag` de arquivo estático ou `last-modified` congelado, o cache do Nginx está ativo.*

---

## ⚡ 4. Procedimento de Correção Imediata (Descongelar o Servidor)

Se as páginas congelarem novamente em cache, basta rodar estes dois comandos no terminal da VPS:

```bash
# 1. Deletar os arquivos de cache do Nginx do aaPanel
rm -rf /www/server/nginx/proxy_cache_dir/* /tmp/nginx_cache/* 2>/dev/null

# 2. Recarregar o Nginx para aplicar a limpeza imediatamente
/etc/init.d/nginx reload
```
*(Ou `systemctl reload nginx`)*

> **O que isso faz:** Limpa instantaneamente todos os arquivos temporários congelados no disco do Nginx e força o servidor a buscar a versão real e atual de cada container Docker.

---

## 🛡️ 5. Blindagens Definitivas Aplicadas no Projeto EpidemioSaaS

Para impedir que o EpidemioSaaS volte a ser cacheado por qualquer proxy do servidor, foram aplicadas quatro camadas de segurança:

### 1. Cabeçalhos HTTP Anti-Cache no `next.config.mjs`
Configurados em todas as rotas do Next.js:
```javascript
{
  key: 'Cache-Control',
  value: 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
},
{
  key: 'Pragma',
  value: 'no-cache'
},
{
  key: 'Expires',
  value: '0'
},
{
  key: 'Surrogate-Control',
  value: 'no-store'
}
```
> **Por que funciona:** `Surrogate-Control: no-store` e `proxy-revalidate` são normas internacionais da RFC HTTP que **proíbem terminantemente** proxies reversos (Nginx, Traefik, Caddy, Cloudflare) de salvar respostas em disco.

### 2. Injeção Forçada no Edge Runtime em `src/middleware.ts`
Mesmo se uma requisição escapar do `next.config.mjs`, o middleware de borda do Next.js injeta os cabeçalhos anti-cache em cada resposta HTTP gerada:
```typescript
response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
response.headers.set('Surrogate-Control', 'no-store');
response.headers.set('X-App-Service', 'epidemiosaas');
```

### 3. Isolamento Total de Portas em `docker-compose.yml`
- O container não amarra mais portas no host Linux (`ports: - "3000:3000"` foi removido).
- Utiliza apenas `expose: - "3000"`, trafegando exclusivamente pela rede interna do Docker.
- O serviço foi batizado como `epidemiosaas-web`, eliminando colisões com nomes genéricos como `app`.

---

## 📋 6. Checklist Seguro para Próximos Deploys no Coolify

Ao subir ou recriar a aplicação no Coolify, siga estritamente estes 3 passos:

1. **Configuração de Domínio (FQDN):**
   - Informe sempre o subdomínio completo e exclusivo do projeto.
   - ✅ **Correto:** `https://epidemiosaas.clickupbot.com`
   - ❌ **Nunca deixe vazio, nunca use `*` e nunca use o domínio raiz se houver outros subdomínios.**
2. **Porta da Aplicação:**
   - Defina como **`3000`** (porta interna padrão da imagem).
3. **No aaPanel (se criar proxy reverso dedicado):**
   - Se for cadastrar o domínio `epidemiosaas.clickupbot.com` no painel do aaPanel para encaminhar para a porta `4443`, **certifique-se de que a opção `Proxy Cache` (ou Cache) esteja DESATIVADA** na aba de configurações do site.
