# ADR 0017 — E-mails enviados de `firefly@brayner.dev` pelo Resend

## Contexto
O aluno precisa receber a confirmação com o link da sala, e o mentor precisa saber
de cada encontro novo. O ADR 0014 escolheu o Resend. O domínio `brayner.dev` já
recebe os e-mails do mentor em outro provedor, o Proton.

## Decisão
- O Resend só envia; o Proton só recebe. O remetente é um endereço que existe, então
  a resposta do aluno chega ao mentor.
- O domínio verificado é o principal, `brayner.dev`. Os registros do Resend ficam em
  nomes próprios (`send`, `rsend` e `resend._domainkey`), sem tocar nos do Proton.
- O código só conhece a classe `Mailer` (`backend/src/emails/`). A implementação usa a
  API por HTTP, sem biblioteca, e a chave só tem permissão de envio.
- Cada mensagem leva uma chave própria do encontro: repetir o envio em 24 horas não
  entrega duas vezes.
- As mensagens saem no mesmo pedido que marca o encontro. Se falharem, o encontro vale
  e fica registrado que a confirmação não saiu (`emailed_at` nulo).
- O e-mail digitado pode ser de outra pessoa, porque não é confirmado. Por isso o nome
  não aceita links, a saudação só usa nomes comuns e as respostas do formulário vão só
  para o mentor.
- As cores são geradas de `design-system/tokens.ts` (`palette.ts`).

Alternativa considerada: enviar pelo próprio Proton. Seria um serviço a menos, mas sem
limite publicado para esse uso, e um problema nos envios atingiria a conta pessoal.

## Consequências
- Positivas:
  - Trocar de serviço muda um arquivo.
- Negativas / trade-offs:
  - O plano grátis para em 100 mensagens por dia. Cada encontro gera ao menos 2.
  - A reputação do domínio principal é dividida com os e-mails pessoais do mentor.
