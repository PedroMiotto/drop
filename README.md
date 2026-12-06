# Drop

Plataforma web minimalista de compartilhamento temporário de arquivos, sem necessidade de cadastro ou login, com expiração automática, exclusão antecipada pelo remetente e moderação por denúncias.

> **English Summary:** **Drop** is a login-free, minimalist web application for temporary file sharing between devices via shareable links or QR codes, built with a **Java 21 + Spring Boot** REST API backend and a **React + Vite** frontend. See the technical documentation in `docs/`.

---

## Estrutura do Projeto

* `backend/` — API REST em Java 21 + Spring Boot 3.4, Flyway, JPA/Hibernate e armazenamento desacoplado (local em `dev` ou Cloudflare R2 em `prod`).
* `frontend/` — Interface web em React + Vite para upload com progresso real, geração de link/QR Code e download de arquivos.
* `docs/` — Documentação técnica (`architecture.md`, `api.md`, `decisions.md`, `roadmap.md`) e protótipos visuais (`docs/mockups/`).

---

## Regras e Limites do MVP

* **Limites por transferência:** até **10 arquivos**, **50 MB** por arquivo e **100 MB** no total.
* **Expiração configurável:** `1h`, `24h` (padrão) ou `7d`, com limpeza automática periódica.
* **Segurança e privacidade:** validação de extensões no cliente e no servidor, proteção contra *path traversal*, token exclusivo de exclusão (`del_...` via `X-Delete-Token` armazenado com hash SHA-256), *rate limiting* e anonimização de IP com salt (`DROP_IP_HASH_SALT`), além de bloqueio automático após denúncias de IPs distintos.

---

## Como Executar Localmente

### Pré-requisitos

* **Java 21** (Maven Wrapper incluído em `backend/`)
* **Node.js** e **npm**
* *(Opcional)* **PostgreSQL** e credenciais **Cloudflare R2** caso rode fora do perfil `dev` (o perfil `dev` usa H2 e armazenamento local)

### 1. Configurar Variáveis de Ambiente

Copie `.env.example` para `.env` na raiz se precisar personalizar portas, origem do frontend ou armazenamento:

```powershell
Copy-Item .env.example .env
```

### 2. Backend (Porta `8080`)

```powershell
cd backend
java "-Dmaven.multiModuleProjectDirectory=$PWD" -cp ".mvn\wrapper\maven-wrapper.jar" org.apache.maven.wrapper.MavenWrapperMain spring-boot:run
```

* **API:** `http://localhost:8080`
* **Swagger UI:** `http://localhost:8080/swagger-ui.html`
* **H2 Console (perfil `dev`):** `http://localhost:8080/h2-console`

### 3. Frontend (Porta `5173`)

```powershell
cd frontend
npm install
npm run dev -- --host
```

* **Interface Web:** `http://localhost:5173` (usar `-- --host` facilita testar pelo celular na mesma rede local via QR Code)

---

## Documentação

* [`docs/architecture.md`](docs/architecture.md) — Visão geral, camadas do backend, separação entre metadados e storage e fluxo completo.
* [`docs/api.md`](docs/api.md) — Contrato dos endpoints REST, payloads, códigos HTTP e tratamento de erros.
* [`docs/decisions.md`](docs/decisions.md) — Principais decisões técnicas e de produto do MVP.
* [`docs/roadmap.md`](docs/roadmap.md) — Escopo atual, o que ficou fora do início e próximos passos.

---

## Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.