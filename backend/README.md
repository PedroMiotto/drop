# Drop Backend API

API REST desenvolvida em Java 21 com Spring Boot 3.4 para transferência temporária e segura de arquivos.

## Regras de Negócio e Limites

- Máximo de **10 arquivos** por transferência.
- Máximo de **50 MB** por arquivo individual e **100 MB** no total por envio.
- Prazos de expiração: **1 hora**, **24 horas** (padrão) ou **7 dias**.
- Bloqueio automático após **2 denúncias** de endereços IP distintos.
- Exclusão antecipada protegida por token exclusivo do remetente.

## Endpoints Principais

- POST /api/transfers — Cria uma transferência (multipart/form-data) e retorna ID, link e token de exclusão.
- GET /api/transfers/{id} — Consulta metadados e lista de arquivos disponíveis.
- GET /api/transfers/{id}/files/{fileId} — Faz o download de um arquivo específico.
- DELETE /api/transfers/{id} — Exclui imediatamente a transferência mediante X-Delete-Token.
- POST /api/transfers/{id}/report — Registra uma denúncia de abuso.

## Como Executar e Testar

### Rodar o servidor (perfil dev com H2)
``powershell
java "-Dmaven.multiModuleProjectDirectory=$PWD" -cp ".mvn\wrapper\maven-wrapper.jar" org.apache.maven.wrapper.MavenWrapperMain spring-boot:run
```

### Executar suíte de testes
``powershell
java "-Dmaven.multiModuleProjectDirectory=$PWD" -cp ".mvn\wrapper\maven-wrapper.jar" org.apache.maven.wrapper.MavenWrapperMain test
```

- **Swagger UI:** http://localhost:8080/swagger-ui.html`r
- **H2 Console:** http://localhost:8080/h2-console (jdbc:h2:mem:dropdb, usuário SA, senha vazia)