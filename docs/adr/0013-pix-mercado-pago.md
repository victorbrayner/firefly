# ADR 0013 — Pix pelo Mercado Pago

## Contexto
Os valores são baixos (R$ 35 a R$ 210), o projeto não pode ter mensalidade, e a confirmação e a devolução precisam ser
automáticas.

## Decisão
Usar o Mercado Pago, só com Pix. Taxa de 0,99% por recebimento, sem mensalidade
(consultada em 22/12/2026, em parte em fontes de terceiros).

Alternativas consideradas:
- **Efí:** 1,19% e certificado digital para manter. É o
  plano B.
- **Asaas:** cerca de R$ 1,99 fixo por cobrança, caro para os nossos valores.

## Consequências
- Positivas:
  - Menor custo por encontro e devolução pela própria API.
- Negativas / trade-offs:
  - Mais uma conta externa para manter, com testes que dependem de pagamento real.
