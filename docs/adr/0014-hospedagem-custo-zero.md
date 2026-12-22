# ADR 0014 — Hospedagem sem custo fixo: Netlify, Neon e Resend

## Contexto
O projeto não pode ter mensalidade e a demanda é pequena. O mentor já hospeda os
seus sites e o domínio no Netlify. O ADR 0010 deixou o provedor em aberto e supõe
contêineres sempre ligados.

## Decisão
- Frontend e backend (NestJS) no Netlify; o backend roda como função, acordado a
  cada requisição.
- PostgreSQL no Neon e e-mails pela API do Resend, ambos no plano grátis.
- Tarefas de horário (lembretes, novas tentativas do Google) rodam a cada 30
  minutos, para o banco poder dormir entre elas e caber no plano grátis.
- As imagens do ADR 0010 continuam válidas como rota de saída, e a regra de
  migrations compatíveis com a versão anterior não muda.

Alternativas consideradas:
- **Render grátis:** dorme após 15 minutos e leva cerca de 1 minuto para acordar;
  mantê-lo acordado com chamadas automáticas é considerado abuso pela equipe
  deles. O Postgres grátis expira em 30 dias.
- **Render pago:** resolve tudo, por cerca de US$ 13 por mês.
- **Cloudflare Workers grátis:** 10 ms de CPU por requisição, pouco para o NestJS.

## Consequências
- Positivas:
  - Custo fixo zero e um só painel para site e servidor.
- Negativas / trade-offs:
  - NestJS como função ainda não foi testado aqui: é a primeira tarefa. Plano B:
    levar a API para dentro do Next.js.
  - A primeira visita após um período parado é mais lenta.
  - Nada pode depender de memória ou de processo contínuo no backend; prazos,
    como o da reserva, são verificados na leitura.
  - O Neon grátis só restaura 6 horas, daí a cópia diária própria.
