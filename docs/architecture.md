# Arquitetura do Projeto Drop

O **Drop** é uma aplicação web minimalista para transferência temporária de arquivos entre dispositivos (como PC e celular via link ou QR Code), sem cadastro nem login.

---

## 1. Visão Geral (Monólito Modular + Frontend Separado)

O projeto é estruturado como um monorepo dividido em duas aplicações independentes que se comunicam por **API REST**:

* **Backend (`Java 21` + `Spring Boot` + `Maven`):** monólito modular organizado por responsabilidade (`controller`, `service`, `repository`, `domain`/`entity`, `dto`, `exception`, `config` e `storage`).
* **Frontend (`React` + `Vite`):** interface web responsiva com temas escuro e claro e alternância de idioma (`EN` / `PT`), consumindo os endpoints do backend.

---

## 2. Separação Entre Metadados e Arquivos

Uma decisão central da arquitetura é **não armazenar arquivos binários dentro do banco de dados**:

* **Banco de dados (PostgreSQL):** guarda apenas metadados da transferência e dos arquivos (identificador curto de 10 caracteres, status, data/hora de expiração, hash SHA-256 do token de exclusão, contagem e tamanho dos arquivos, além de dados de controle/denúncia).
* **Armazenamento de arquivos (`FileStorageService`):** salva e lê o conteúdo dos arquivos fora do banco. Em desenvolvimento, utiliza armazenamento local (`uploads-temp/`); em produção, pode ser trocado por um armazenamento compatível com S3 sem alterar as regras de negócio.

---

## 3. Responsabilidade das Camadas do Backend

* **Controller (`TransferController`):** recebe as requisições HTTP (`multipart/form-data`, parâmetros de rota e cabeçalhos), delega o processamento ao `Service` e formata as respostas.
* **Service (`TransferService`, `FileValidationService`, `RateLimitService`, `SecurityHelper`):** valida limites do lote e de cada arquivo (até **10 arquivos**, **50 MB por arquivo** e **100 MB no total**, além do bloqueio de extensões executáveis/perigosas e proteção contra *path traversal*), gera o ID curto e o token de exclusão (`del_...` armazenado como hash SHA-256), aplica *rate limiting* por hash de IP, processa denúncias e gerencia expiração e remoção.
* **Repository / Domain / DTO:** acessa os metadados no banco, representa o estado da transferência (`ACTIVE`, `DELETED`, `BLOCKED`, expirada) e expõe apenas os campos necessários nas respostas da API.
* **Exception / Config / Storage:** padroniza respostas de erro, configura CORS, cabeçalhos de segurança e rotina agendada (`@Scheduled`), e isola o armazenamento físico dos arquivos.

---

## 4. Fluxo Principal de Ponta a Ponta

1. **Seleção e validação:** o usuário seleciona ou arrasta arquivos na tela inicial e na área de revisão, com validação prévia no cliente e revalidação no servidor.
2. **Envio com progresso real:** o frontend envia os arquivos via `XMLHttpRequest` acompanhando o progresso em tempo real e permitindo cancelar o envio (`xhr.abort()`) ou tentar novamente em caso de falha de rede.
3. **Criação e compartilhamento:** o backend valida os arquivos, salva os binários via `FileStorageService`, grava os metadados e devolve o ID da transferência, a data/hora de expiração e o token de exclusão (`deleteToken`). O frontend exibe o link e gera o QR Code localmente.
4. **Consulta e download:** ao abrir `/d/{id}` em outro dispositivo, o frontend busca os metadados (`GET /api/transfers/{id}`) e baixa cada arquivo via `fetch` + `Blob` respeitando o nome original em `Content-Disposition: attachment`.
5. **Expiração, exclusão ou bloqueio:** o remetente pode apagar a transferência antes do prazo (`DELETE /api/transfers/{id}` com `X-Delete-Token`), denúncias repetidas podem bloquear o item (`POST /api/transfers/{id}/report`) e uma rotina agendada (`@Scheduled` a cada 15 minutos) remove arquivos e registros expirados ou inativos.