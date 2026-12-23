# ADR 0018 — Cópia de segurança diária no Google Drive do mentor

## Contexto
O Neon grátis só volta 6 horas no tempo (ADR 0014). Um erro percebido no dia seguinte, ou a
perda da conta, levaria embora todos os encontros. O projeto não pode ter custo fixo, e os
dados dos alunos não podem passar por mais um serviço sem necessidade.

## Decisão
- A tarefa de 30 minutos faz uma cópia por dia, na primeira passada, e a envia ao Google Drive
  do mentor com a mesma autorização da agenda. A permissão é a `drive.file`: o Firefly só
  alcança os arquivos que ele criou.
- A cópia é um arquivo SQL compactado, montado pela própria API a partir de um retrato único do
  banco. As funções do Netlify não têm o `pg_dump`. As tabelas vêm das migrations, e o
  arquivo traz só os dados.
- Tabela nova entra na cópia sozinha. Ficam de fora sessões, a autorização do Google,
  tentativas de agendamento e o registro das próprias cópias.
- O arquivo não é cifrado: só o mentor abre o Drive dele, e uma chave perdida tornaria as
  cópias inúteis.
- Ficam as dos últimos 30 dias, e as antigas são apagadas sem passar pela lixeira, porque a
  página de privacidade promete esse prazo. Elas só são apagadas depois que uma nova chega
  inteira.
- Cada endereço do site tem a sua pasta, para a prévia nunca apagar cópias da produção.
- Falhas são tentadas de novo a cada 30 minutos. A partir das 6 horas, o mentor recebe um e-mail,
  no máximo um por dia. A área dele avisa quando falta a permissão ou quando nem ontem houve cópia.

Alternativas descartadas: `pg_dump` pelo GitHub Actions (o banco e o Google passariam a ter chaves
em mais um lugar, e o repositório é público) e um serviço de armazenamento (mais uma conta).

## Consequências
- Positivas:
  - Custo zero, e nenhum serviço novo recebe os dados dos alunos.
  - Restaurar não depende do Firefly estar no ar (`docs/restauracao.md`).
- Negativas / trade-offs:
  - Perde-se até um dia de encontros em uma restauração.
  - A cópia é montada na memória e precisa caber nos 30 segundos da função. Serve para o
    tamanho deste projeto; com dezenas de milhares de encontros, precisará mudar.
  - Quem entrar na conta do Google do mentor lê as cópias.
