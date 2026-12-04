import type { ReactNode } from 'react';
import { Rule } from '../components/ui/Star';

export function PageHeader({ eyebrow, title, lead, children, tone = 'cream' }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; tone?: 'cream' | 'navy' }) {
  return (
    <header className={`page-head page-head--${tone}`}>
      <div className="container">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-xl">{title}</h1>
        <Rule className="page-head__rule" />
        {lead && <p className="lead page-head__lead">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
