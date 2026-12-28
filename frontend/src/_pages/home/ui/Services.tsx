import Link from 'next/link';
import { Button, GrassBed } from 'design-system';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import css from './services.module.css';

export const LESSON_MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Aula particular')}`;

export const Services = () => (
  <section className={css.services} aria-labelledby="h-serv">
    <h2 id="h-serv">Como posso ajudar</h2>
    <article className={css.mentoring} data-tone="sun">
      <h3>Mentoria de carreira</h3>
      <p>
        Tiro suas dúvidas sobre a área e ajudo a planejar os estudos e as metas para você chegar lá.
      </p>
      <dl>
        <div>
          <dt>Duração</dt>
          <dd>30 minutos</dd>
        </div>
        <div>
          <dt>Preço</dt>
          <dd>Grátis</dd>
        </div>
        <div>
          <dt>Onde</dt>
          <dd>Google Meet</dd>
        </div>
      </dl>
      <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
        Ver horários da mentoria
      </Button>
      <GrassBed />
    </article>
    <article className={css.lesson}>
      <h3>Aula particular</h3>
      <p>
        Você escolhe o tema e a gente estuda junto, no seu ritmo, online ou presencial. O horário e
        o valor a gente combina por e-mail.
      </p>
      <dl>
        <div>
          <dt>Duração</dt>
          <dd>1, 2 ou 3 horas</dd>
        </div>
        <div>
          <dt>Preço</dt>
          <dd>A combinar</dd>
        </div>
      </dl>
      <Button as="a" href={LESSON_MAIL}>
        Combine por e-mail
      </Button>
      {/* O botão não faz nada em quem não tem programa de e-mail. */}
      <p className={css.address}>
        Ou escreva para <a href={LESSON_MAIL}>{CONTACT_EMAIL}</a>
      </p>
    </article>
  </section>
);
