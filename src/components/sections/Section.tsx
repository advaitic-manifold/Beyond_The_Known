import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Station of the 3D journey shown behind this section. */
  station?: string;
  title: string;
  intro?: string;
  /** 'aside' keeps text in the left column; 'wide' spans the page for instruments. */
  layout?: 'aside' | 'wide';
  headingLevel?: 1 | 2;
  children?: ReactNode;
}

export function Section({ id, station = id, title, intro, layout = 'aside', headingLevel = 2, children }: Props) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section id={id} data-station={station} className={`section section--${layout}`} aria-labelledby={`${id}-title`} tabIndex={-1}>
      <div className="section__inner">
        <header className="section__head">
          <Heading id={`${id}-title`}>{title}</Heading>
          {intro && <p className="lede">{intro}</p>}
        </header>
        {children}
      </div>
    </section>
  );
}
