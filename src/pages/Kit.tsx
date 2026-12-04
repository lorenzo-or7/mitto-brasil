import { KitBuilder } from '../components/kit/KitBuilder';
import { usePageMeta } from '../lib/router';

export default function Kit() {
  usePageMeta('Monte seu kit', 'Monte uma caixa Mitto com os sabores que você escolhe: 6 garrafas de 1 L ou 12 de 300 ml.');
  return (
    <div className="page section--paper kit-page">
      <div className="container page-pad"><KitBuilder headingLevel={1} /></div>
    </div>
  );
}
