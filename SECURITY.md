# Política de Segurança — Drop

## Salvaguardas Implementadas

* **Validação de Arquivos:** Bloqueio de extensões executáveis e perigosas, proteção contra *path traversal* e verificação de limites (máx. 10 arquivos, 50 MB por arquivo e 100 MB no total).
* **Privacidade e Anonimização:** Endereços IP são convertidos com hash criptográfico e salt (`DROP_IP_HASH_SALT`) antes de qualquer registro.
* **Controle de Acesso e Exclusão:** Cada transferência recebe um token único (`X-Delete-Token`) armazenado como hash SHA-256, permitindo apenas ao remetente apagar os arquivos antecipadamente.
* **Expiração Automática e Moderação:** Limpeza periódica de transferências expiradas e bloqueio automático após 2 denúncias de IPs distintos.

## Como Reportar uma Vulnerabilidade

Se encontrar uma falha de segurança, **não abra uma issue pública**. Envie um relato privado aos mantenedores com os passos para reproduzir o problema e o impacto estimado.