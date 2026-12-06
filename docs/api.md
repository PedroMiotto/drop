# Contrato da API REST — Projeto Drop

Este documento descreve a comunicação HTTP entre o frontend (**React + Vite**) e o backend (**Java 21 + Spring Boot**) do **Drop**[cite: 7].

---

## 1. Regras Gerais e Limites do MVP

* **Formato de envio de transferência:** `multipart/form-data` com os arquivos e a expiração escolhida (`1h`, `24h` ou `7d`; padrão `24h`)[cite: 7].
* **Limites validados no servidor:**
  * Até **10 arquivos** por transferência[cite: 7].
  * Até **50 MB** por arquivo[cite: 7].
  * Até **100 MB** no total por transferência[cite: 7].
  * Bloqueio de extensões executáveis ou perigosas e proteção contra *path traversal*[cite: 7].
* **Identificadores e segurança:**
  * Cada transferência recebe um ID curto aleatório (10 caracteres)[cite: 7].
  * A exclusão antecipada usa um token exclusivo (`del_...`) entregue na criação e armazenado apenas como hash SHA-256 no banco[cite: 7].
  * Requisições passam por *rate limiting* baseado em hash de IP[cite: 7].

---

## 2. Endpoints

### `POST /api/transfers` — Criar transferência
Recebe os arquivos e a expiração escolhida, valida limites e extensões, grava os arquivos fora do banco via `FileStorageService`, salva os metadados e devolve os dados da transferência criada[cite: 7].

* **Entrada:** `multipart/form-data` (`files`, `expiration` opcional entre `1h`, `24h` e `7d`)[cite: 7].
* **Saída esperada (sucesso):** ID da transferência, data/hora de expiração (`expiresAt`), informações dos arquivos e `deleteToken` (`del_...`) para o remetente gerenciar a exclusão[cite: 7].
* **Códigos de status comuns:** `201` (criado), `400` (validação inválida / limite excedido / extensão bloqueada), `429` (limite de requisições excedido)[cite: 7].

### `GET /api/transfers/{id}` — Consultar detalhes da transferência
Retorna os metadados públicos necessários para a tela de download (`id`, `expiresAt`, `totalSizeBytes`, `fileCount` e lista de arquivos com `fileId`, nome e tamanho)[cite: 7].

* **Códigos de status comuns:** `200` (ativa e dentro do prazo), `404` (não encontrada), `410` (expirada, removida ou bloqueada)[cite: 7].

### `GET /api/transfers/{id}/files/{fileId}` — Baixar arquivo
Envia o fluxo (*stream*) do arquivo solicitado com `Content-Disposition: attachment` em UTF-8 e `Content-Type` detectado[cite: 7].

* **Códigos de status comuns:** `200` (download iniciado), `404` (transferência ou arquivo não encontrado), `410` (transferência expirada, excluída ou bloqueada)[cite: 7].

### `DELETE /api/transfers/{id}` — Excluir transferência antecipadamente
Permite que o remetente apague a transferência antes do prazo de expiração[cite: 7].

* **Entrada:** cabeçalho `X-Delete-Token` com o token `del_...` da transferência[cite: 7].
* **Comportamento:** valida o hash do token, remove os arquivos do armazenamento e marca a transferência como `DELETED`[cite: 7].
* **Códigos de status comuns:** `200` ou `204` (removida), `401` ou `403` (token inválido/ausente), `404` ou `410` (já inexistente/expirada)[cite: 7].

### `POST /api/transfers/{id}/report` — Denunciar transferência
Registra denúncia de forma idempotente por hash de IP; ao atingir o limite configurado (`reportsToBlock`), bloqueia a transferência (`BLOCKED`) e remove os arquivos do armazenamento[cite: 7].

* **Códigos de status comuns:** `200` ou `202` (denúncia registrada), `404` ou `410` (transferência não encontrada ou já indisponível)[cite: 7].

---

## 3. Respostas de Erro

* Transferências inexistentes, expiradas, excluídas pelo remetente ou bloqueadas por denúncia retornam `404` ou `410`, permitindo ao frontend exibir a tela limpa de indisponibilidade/expiração em vez de JSON bruto[cite: 7].
* Erros de validação ou limite retornam status `400` (ou `413`/`429` conforme o caso) com mensagem clara e codificação UTF-8 preservada[cite: 7].