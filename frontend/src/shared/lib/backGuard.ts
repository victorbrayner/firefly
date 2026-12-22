type Handler = (event: PopStateEvent) => void;
let handler: Handler | null = null;

/* O navegador avisa do "voltar" na ordem em que os ouvintes foram registrados. Este é registrado
   por instrumentation-client.ts, antes do roteador do Next, para poder segurar a troca de tela. */
export function listenBeforeRouter() {
  window.addEventListener('popstate', (event) => handler?.(event));
}

/* Só uma tela por vez segura o voltar. Devolve a função que solta. */
export function guardBack(next: Handler) {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
}
