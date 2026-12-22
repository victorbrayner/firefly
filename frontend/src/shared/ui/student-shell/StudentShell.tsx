import type { ReactNode } from 'react';
import Link from 'next/link';
import { Brand, Fireflies, Grass, ThemeSwitch } from 'design-system';
import { CONTACT_EMAIL, INSTAGRAM_URL, LINKEDIN_URL, routes } from '@/shared/config';
import css from './student-shell.module.css';

const Contacts = ({ children }: { children: ReactNode }) => (
  <div className={css.footEnd}>
    <p>{children}</p>
    <nav aria-label="Contato e privacidade">
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener">
        Instagram
      </a>
      <a href={LINKEDIN_URL} target="_blank" rel="noopener">
        LinkedIn
      </a>
      <a href={`mailto:${CONTACT_EMAIL}`}>E-mail</a>
      {/* Em outra aba, para não perder um agendamento pela metade. */}
      <a href={routes.privacy} target="_blank">
        Privacidade
      </a>
    </nav>
  </div>
);

const MANAGE = 'Já agendou? Use o link que está no seu e-mail para mudar ou cancelar.';
const HELP = 'Ficou alguma dúvida? Escreva para mim.';

type Props = {
  children: ReactNode;
  narrow?: boolean;
  // 'joined' continua o jardim que a própria tela já traz.
  garden?: 'joined';
  help?: boolean;
  back?: string;
};

const Header = () => (
  <header className={css.top}>
    <Brand as={Link} href={routes.home} />
    <ThemeSwitch />
  </header>
);

const names = (...list: (string | false | undefined)[]) => list.filter(Boolean).join(' ');

/* Telas internas do aluno: o jardim é só o chão, com grama baixa e o rodapé. */
export function StudentShell({ children, narrow, garden, help, back }: Props) {
  return (
    <div className={css.app} data-app="">
      <Header />
      <main className={names(css.wrap, narrow && css.narrow)}>
        {back && (
          <Link className={css.back} href={back}>
            Voltar
          </Link>
        )}
        {children}
      </main>
      <footer
        className={names(css.foot, css.floor, garden && css.joined)}
        data-tone="night"
        data-bleed=""
      >
        {!garden && (
          <>
            <Grass layer="far" height={72} />
            <Grass layer="near" height={44} />
          </>
        )}
        <div>
          <Contacts>{help ? HELP : MANAGE}</Contacts>
        </div>
      </footer>
    </div>
  );
}

/* Página inicial: o rodapé é um jardim inteiro, com a última chamada. */
export function HomeShell({ children, closing }: { children: ReactNode; closing: ReactNode }) {
  return (
    <div className={css.app} data-app="">
      <Header />
      <main className={names(css.wrap, css.home)}>
        {children}
        <footer className={css.foot} data-tone="night" data-bleed="">
          <Grass layer="far" height={132} />
          <Grass layer="near" height={84} />
          <Fireflies />
          {closing}
          <Contacts>{MANAGE}</Contacts>
        </footer>
      </main>
    </div>
  );
}
