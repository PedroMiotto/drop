# Contribuindo com o Drop

# Contribuindo com o Drop

Obrigado pelo interesse em contribuir com o **Drop**!

## Como Começar

1. Faça um fork deste repositório e clone-o na sua máquina.
2. Crie uma branch descritiva a partir da `main` (ex.: `feat/nova-funcionalidade` ou `fix/correcao-upload`).
3. Copie `.env.example` para `.env` se precisar ajustar configurações locais.

## Padrões de Desenvolvimento

* **Backend:** Mantenha cobertura de testes unitários e de integração. Nunca comite arquivos compilados (`target/`) ou bancos locais.
* **Frontend:** Respeite os design tokens (`tokens.css`), contraste WCAG 2.2 AA, navegação por teclado e suporte aos temas escuro e claro.
* **Segurança:** Nunca inclua chaves, tokens ou senhas reais nos commits.

## Fluxo de Pull Request

1. Garanta que todos os testes passam localmente.
2. Escreva mensagens de commit claras e objetivas.
3. Abra um Pull Request descrevendo o problema resolvido e como testar a alteração.