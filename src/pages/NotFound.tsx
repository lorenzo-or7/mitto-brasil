import { href, usePageMeta } from '../lib/router';
import { Rule } from '../components/ui/Star';

export default function NotFound() {
  usePageMeta('Página não encontrada');
  return (
    <div className="page notfound">
      <div className="container">
        <p className="notfound-num" aria-hidden="true">404</p>
        <h1 className="display-lg">Esta página não existe.</h1>
        <Rule />
        <p className="lead">O endereço pode ter mudado. Volte ao início ou veja todos os produtos.</p>
        <div className="row-actions">
          <a className="btn btn--primary" href={href('/')}>Ir para o início</a>
          <a className="btn btn--ghost" href={href('/produtos')}>Ver produtos</a>
        </div>
      </div>
    </div>
  );
}
