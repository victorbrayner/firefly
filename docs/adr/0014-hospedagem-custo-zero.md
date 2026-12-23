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
  Quem as chama é a função `tick`, que o Netlify só agenda em produção e interrompe
  aos 30 segundos; na prévia, o script de publicação a chama uma vez.
- O backend é juntado em um arquivo único com esbuild (`bundle:netlify`) a partir
  do `dist`, e a função só o carrega. O empacotador do Netlify descarta sem avisar
  dependências instaladas pelo pnpm, e o esbuild sozinho não gera os metadados
  dos decorators.
- A API fica em `/api/*` do mesmo site, em endereço público. Só responde a quem
  envia a `API_KEY`, conhecida pelo servidor do frontend; sem ela a requisição é
  recusada antes de acordar o banco.
- O pacote é montado em Linux: o adaptador do Next.js cria links simbólicos que o
  Windows recusa.
- `scripts/netlify-deploy.sh` aplica as migrations, monta e publica, e depois
  confere que nenhum arquivo interno do build ficou público. Prévias usam a
  ramificação `preview` do Neon; a produção usa a `main`.
- O `ci.yml` monta e publica no GitHub Actions, só depois de todos os testes:
  `develop` na prévia e `main` em produção. As chaves ficam em ambientes do
  GitHub (`preview` e `production`) que só aceitam a branch correspondente.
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
  - A primeira visita após um período parado é mais lenta. Medido em 22/12/2026,
    na prévia, do Brasil, em uma página que lê o banco pelo NestJS: 6,0 s na
    primeira visita após 16 minutos parado (uma medição, com o banco dormindo),
    1,0 s na segunda e 0,5 s nas seguintes. Pelos horários do Neon, a maior parte
    da espera é das funções, não do banco. Por isso a página inicial não deve
    depender da API, e pode acordá-la enquanto o aluno lê.
  - Se essa espera incomodar no uso real, o plano B é levar a API para dentro do
    Next.js, o que elimina uma das duas funções a acordar.
  - Nada pode depender de memória ou de processo contínuo no backend; prazos,
    como o da reserva, são verificados na leitura.
  - As tarefas de horário gastam cerca de 30 das 100 horas de computação mensais do
    Neon (estimativa de 23/12/2026): 48 vezes por dia, 5 minutos até o banco dormir
    de novo, com 0,25 CU. As visitas somam a isso, e a prévia divide o mesmo limite.
    Se as 100 horas acabarem, o banco para até o mês seguinte. No Netlify, supondo 3
    segundos e 1 GB por execução, são cerca de 12 dos 300 créditos mensais.
  - O Neon grátis só restaura 6 horas, daí a cópia diária própria (ADR 0018).
