# Roadmap do Projeto Drop

Este documento organiza a evolução do **Drop** entre o escopo atual do MVP, o que ficou intencionalmente fora do início e as próximas melhorias planejadas.

---

## 1. O que Faz Parte do MVP Atual

* **Envio e transferência temporária:** seleção ou arrastar e soltar de arquivos, acompanhamento real de progresso com cancelamento (`xhr.abort()`) e geração de link compartilhável + QR Code local.
* **Limites e validações:** até 10 arquivos por transferência, até 50 MB por arquivo e até 100 MB no total, com validação no cliente e no servidor e bloqueio de extensões executáveis/perigosas.
* **Download e ciclo de vida:** consulta de metadados e download de arquivos via stream, expiração configurável (`1h`, `24h` e `7d`), exclusão antecipada pelo remetente via token (`del_...` / `X-Delete-Token`), denúncias com bloqueio automático ao atingir o limite e limpeza automática periódica (`@Scheduled`).
* **Interface e experiência:** temas escuro e claro, alternância de idioma (`EN` / `PT`), layout responsivo e separação entre metadados no PostgreSQL e arquivos fora do banco via `FileStorageService`.

---

## 2. O que Ficou Fora do Escopo Inicial

* **Contas de usuário, login e autenticação:** transferências públicas por link sem cadastro prévio.
* **Armazenamento em nuvem / S3 em produção:** no ambiente local atual, os arquivos ficam em diretório temporário (`uploads-temp/`), embora a abstração via `FileStorageService` já prepare a troca futura.
* **Download agrupado em `.zip` e visualização prévia avançada:** o download no MVP acontece arquivo por arquivo.
* **Aplicativo mobile nativo ou extensão de navegador:** o foco inicial é a web responsiva (desktop e mobile via navegador).

---

## 3. Próximas Melhorias e Evoluções Futuras

* **Refinamentos de qualidade e documentação:** fechar o `README.md`, garantir codificação UTF-8 explícita nas respostas JSON de erro do backend, alinhar o fallback de idioma (`EN`/`PT`) no frontend e concluir as validações práticas na rede local e no Git/GitHub.
* **Armazenamento em nuvem (S3 / compatível):** implementar adaptador de storage em nuvem sem alterar as regras de negócio de expiração, exclusão e validação.
* **Pacote `.zip` e melhorias de usabilidade:** permitir baixar todos os arquivos de uma transferência de uma vez e refinar feedbacks visuais e de acessibilidade.
* **Expansão de clientes:** avaliar futuramente um cliente mobile ou integrações adicionais consumindo a mesma API REST.