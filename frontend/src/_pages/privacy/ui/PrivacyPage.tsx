import type { ReactNode } from 'react';
import { Muted } from 'design-system';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { PageTitle, StudentShell } from '@/shared/ui';
import css from './privacy.module.css';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={css.section}>
    <h2>{title}</h2>
    {children}
  </section>
);

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export function PrivacyPage() {
  return (
    <StudentShell narrow help back={routes.home}>
      <div className={css.page}>
        <PageTitle>Privacidade</PageTitle>
        <p>
          O Firefly é a agenda das minhas mentorias e aulas. Eu sou Victor Brayner, pessoa física, e
          respondo pelos dados que você deixa aqui. Uso só o necessário para o nosso encontro
          acontecer. Não vendo os seus dados nem os uso para propaganda.
        </p>

        <Section title="O que eu guardo">
          <ul>
            <li>
              <strong>O que você escreve ao agendar:</strong> nome, e-mail e as respostas do
              formulário.
            </li>
            <li>
              <strong>Os seus encontros:</strong> dia, hora, mudanças, cancelamentos e se você
              compareceu.
            </li>
            <li>
              <strong>Tentativas de agendar:</strong> um código criado a partir do endereço IP da
              sua conexão, para limitar pedidos repetidos. Não guardo o endereço. O código vale por
              uma hora e é apagado no próximo pedido de agendamento que chegar depois disso.
            </li>
          </ul>
          <p>
            Você não cria conta nem senha. O que você digita só é enviado quando você confirma o
            agendamento. Não preciso de documentos nem de dados de saúde, então não os inclua nas
            respostas.
          </p>
        </Section>

        <Section title="Idade mínima">
          <p>
            As mentorias e aulas são só para maiores de 18 anos. Se eu souber que guardei dados de
            alguém mais novo, apago.
          </p>
        </Section>

        <Section title="Para que eu uso">
          <ul>
            <li>Marcar o encontro e enviar a confirmação, o link e os lembretes por e-mail.</li>
            <li>Me preparar para a nossa conversa.</li>
            <li>Aplicar as regras da mentoria grátis, como o intervalo de 15 dias e as faltas.</li>
            <li>Evitar que alguém ocupe a agenda com pedidos em massa.</li>
            <li>Contar quantos encontros aconteceram e como as pessoas chegaram até aqui.</li>
          </ul>
          <p>
            Pela Lei Geral de Proteção de Dados (LGPD), os dois primeiros usos são necessários para
            prestar o serviço que você pediu. Os outros são interesse legítimo: manter as vagas
            justas e melhorar a mentoria.
          </p>
        </Section>

        <Section title="Quem mais recebe">
          <p>Estes serviços fazem o Firefly funcionar e recebem só o que precisam para isso:</p>
          <ul>
            <li>
              <strong>Netlify:</strong> hospeda o site. Registra dados técnicos do acesso, como o
              endereço IP.
            </li>
            <li>
              <strong>Neon:</strong> guarda o banco de dados.
            </li>
            <li>
              <strong>Resend:</strong> envia os e-mails.
            </li>
            <li>
              <strong>Google:</strong> guarda o encontro na minha agenda, cria a sala do Google Meet
              e guarda as cópias de segurança.
            </li>
          </ul>
          <p>Eles podem guardar dados fora do Brasil.</p>
        </Section>

        <Section title="Acesso à minha conta do Google">
          <p>
            Só eu, o mentor, conecto uma conta do Google ao Firefly. O acesso serve para ver os meus
            horários ocupados e para criar, mudar e apagar os encontros na minha agenda. Serve
            também para guardar as cópias de segurança no meu Google Drive, onde o Firefly só
            alcança os arquivos que ele mesmo criou. O Firefly não pede acesso à sua conta do
            Google, e os dados da minha não são vendidos nem usados para propaganda ou para treinar
            inteligência artificial.
          </p>
        </Section>

        <Section title="Por quanto tempo">
          <p>
            Apago o seu nome, o seu e-mail e as suas respostas 12 meses depois do seu último
            encontro, ou antes, se você pedir. Os eventos também saem da minha agenda. Para contar
            os encontros, ficam só a data, se houve presença e como a pessoa soube da mentoria, sem
            nada que identifique você. As cópias de segurança somem em até 30 dias depois disso.
          </p>
        </Section>

        <Section title="No seu navegador">
          <p>
            O site guarda no seu navegador a escolha entre tema claro e escuro e, enquanto você
            agenda, o horário escolhido e o que você escreveu no formulário, para nada se perder se
            a página recarregar. Isso some quando você marca o encontro ou fecha a aba. Não há
            cookies de propaganda nem ferramentas que acompanham a sua navegação.
          </p>
        </Section>

        <Section title="Os seus direitos">
          <p>
            Você pode pedir para ver, corrigir, receber uma cópia ou apagar os seus dados, e se opor
            a algum uso. Escreva para <Mail />, de preferência pelo mesmo e-mail do agendamento, e
            eu respondo em até 15 dias. Se a resposta não resolver, você pode procurar a Autoridade
            Nacional de Proteção de Dados (ANPD).
          </p>
        </Section>

        <Section title="Mudanças nesta página">
          <p>Se algo mudar no uso dos dados, eu atualizo o texto e a data abaixo.</p>
          <Muted>Atualizado em 28 de dezembro de 2026.</Muted>
        </Section>
      </div>
    </StudentShell>
  );
}
