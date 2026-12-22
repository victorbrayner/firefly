import { prefersStill } from '../motion';
import { sunrise } from './sunrise';

export type Theme = 'light' | 'dark';
const KEY = 'firefly-theme';
const listeners = new Set<() => void>();

export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setTheme(theme: Theme) {
  if (theme === currentTheme()) return;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* navegador sem armazenamento: vale só para esta visita */
  }
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    listeners.forEach((listener) => listener());
  };
  if (prefersStill()) apply();
  else sunrise(theme === 'light', apply);
}

/* Vai no <head>, antes de pintar a tela, para o tema não piscar. Claro é o padrão; escuro só
   quando a pessoa escolhe. Também esconde o ponto final do título até o vaga-lume pousar. */
export const themeScript = `(function(){var d=document.documentElement;d.dataset.theme='light';try{if(localStorage.getItem('${KEY}')==='dark')d.dataset.theme='dark'}catch(e){}if(location.pathname==='/'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.dataset.awaiting='firefly'})()`;
