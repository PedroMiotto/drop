# Decisões Técnicas — Projeto Drop

Este documento registra as principais decisões arquiteturais e técnicas tomadas durante o desenvolvimento do **Drop**, explicando o contexto, o motivo da escolha, alternativas consideradas e os impactos práticos de cada decisão.

---

## 1. Monólito Modular no Backend + Frontend Separado

* **Contexto:** O Drop é um projeto de aprendizado e portfólio que precisa ser fácil de entender, manter e evoluir sem complexidade operacional desnecessária.
* **Decisão:** Adotar um backend em **Java 21 + Spring Boot** estruturado como monólito modular (`controller`, `service`, `repository`, `domain`/`entity`, `dto`, `exception`, `config`, `storage`), separado de um frontend em **React + Vite** que se comunica exclusivamente via API REST.
* **Alternativas consideradas:** Microsserviços ou frontend renderizado no servidor.
* **Consequências:** Mantém o código coeso, facilita o estudo de cada camada e prepara o backend para ser consumido no futuro por outros clientes (como um aplicativo mobile nativo) sem reescrever as regras de negócio.

---

## 2. Metadados no PostgreSQL e Arquivos Fora do Banco (`FileStorageService`)

* **Contexto:** Transferências envolvem arquivos binários de até 50 MB por arquivo e 100 MB por transferência, com ciclo de vida curto e remoção periódica.
* **Decisão:** Guardar apenas os metadados da transferência e dos arquivos no **PostgreSQL**, delegando a leitura, gravação e exclusão dos conteúdos dos arquivos à interface `FileStorageService` (com implementação local em `uploads-temp/` no desenvolvimento e opção compatível com S3, como Cloudflare R2, na produção).
* **Alternativas consideradas:** Armazenar arquivos como `BYTEA` / `BLOB` diretamente no PostgreSQL.
* **Consequências:** Evita inchar o banco de dados com dados binários temporários e permite trocar o tipo de armazenamento em produção sem alterar `TransferService` ou `TransferController`.

---

## 3. Token de Exclusão com Hash SHA-256 (`del_...`) e Sem Login

* **Contexto:** O Drop funciona sem cadastro ou login, mas o remetente precisa ter a opção de apagar uma transferência antes do prazo de expiração.
* **Decisão:** Ao criar uma transferência (`POST /api/transfers`), gerar um token exclusivo (`del_...`) retornado apenas uma vez ao remetente e armazenar no banco **somente o seu hash SHA-256**, validando-o no header `X-Delete-Token` durante o `DELETE /api/transfers/{id}`.
* **Alternativas consideradas:** Exigir conta de usuário ou guardar o token em texto puro no banco.
* **Consequências:** Preserva a simplicidade do fluxo anônimo e reduz o risco caso os metadados do banco sejam consultados, exigindo que o remetente guarde o link/token enquanto a transferência está ativa.

---

## 4. Identificadores Curtos Imprevisíveis e Privacidade com Hash de IP

* **Contexto:** Como os links são compartilhados diretamente (inclusive via QR Code), eles não devem ser sequenciais, e o sistema precisa prevenir abusos sem violar a privacidade dos usuários.
* **Decisão:** Gerar IDs curtos aleatórios de 10 caracteres com fonte criptograficamente segura (`SecureRandom`) e aplicar *rate limiting* e controle de denúncias usando **hash SHA-256 com salt** do endereço IP em vez de salvar IPs em texto puro.
* **Alternativas consideradas:** IDs numéricos sequenciais ou armazenamento direto de endereços IP.
* **Consequências:** Dificulta adivinhação de links e alinha o projeto às boas práticas de minimização de dados da LGPD, com o custo de configurar corretamente o `salt` em cada ambiente.

---

## 5. Progresso Real com `XMLHttpRequest` e Download via `fetch` + `Blob`

* **Contexto:** O usuário precisa acompanhar o avanço real do upload, cancelar envios em andamento e baixar arquivos mantendo o nome original e tratando estados de erro de forma limpa.
* **Decisão:** Utilizar `XMLHttpRequest` no envio para acompanhar `xhr.upload.onprogress` e permitir `xhr.abort()`, e utilizar `fetch` + `Blob` no download para ler o `Content-Disposition` e lidar com respostas `404`/`410` exibindo a tela apropriada de indisponibilidade/expiração.
* **Alternativas consideradas:** `fetch` padrão sem progresso de upload ou abertura direta de URL sem tratamento prévio de status de erro.
* **Consequências:** Garante barra de progresso real, cancelamento confiável e experiência consistente em erros, com um pouco mais de código de integração do que uma chamada simples.

---

## 6. Geração de QR Code no Cliente e Download Individual no MVP

* **Contexto:** Após concluir o envio, o destinatário precisa abrir o link facilmente em outro dispositivo (como um celular) e baixar os arquivos sem sobrecarregar o servidor no MVP.
* **Decisão:** Gerar o QR Code localmente no frontend a partir da URL da transferência e disponibilizar o download individual de cada arquivo (`GET /api/transfers/{id}/files/{fileId}`) no MVP.
* **Alternativas consideradas:** Gerar imagem de QR Code no backend ou empacotar múltiplos arquivos em um `.zip` no servidor durante o MVP.
* **Consequências:** Reduz carga de processamento e memória no backend e evita atrasos na criação de arquivos compactados grandes no MVP, deixando o download em lote (`.zip`) como melhoria futura documentada.

---

## 7. Ausência Proposital de Infraestrutura Complexa no MVP

* **Contexto:** Como projeto de estudo e portfólio, adicionar componentes extras sem necessidade real aumenta o custo de manutenção e distrai do núcleo do problema.
* **Decisão:** Não incluir Redis, WebSocket, WebRTC, filas externas ou microsserviços no MVP, utilizando agendamento nativo do Spring (`@Scheduled` a cada 15 minutos) para limpeza de itens expirados/inativos.
* **Alternativas consideradas:** Cache distribuído com Redis ou notificações em tempo real via WebSocket.
* **Consequências:** Mantém a arquitetura enxuta e fácil de rodar localmente; caso o volume ou a quantidade de instâncias cresça no futuro, esses componentes podem ser reavaliados com justificativa concreta.