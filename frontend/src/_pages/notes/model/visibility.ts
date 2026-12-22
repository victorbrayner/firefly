// O exemplo só existe no desenvolvimento e nos testes: no site publicado, qualquer
// visitante poderia gravar no banco. scripts/netlify-deploy.sh liga a variável.
export const isExampleHidden = () => process.env.HIDE_EXAMPLE === 'true';
