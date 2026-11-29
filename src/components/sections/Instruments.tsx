import type { ReactNode } from 'react';
import { site } from '../../data';
import { SENTINEL_STAGES } from '../../data/sentinel';
import { href } from '../../lib/url';
import { Section } from './Section';
import { Template } from '../ui/Template';

export function Sentinel({ children, standalone }: { children?: ReactNode; standalone?: boolean }) {
  const project = site.projects.find((p) => p.flagship);
  return (
    <Section id="sentinel" title="Cosmic Sentinel" layout="wide" headingLevel={standalone ? 1 : 2}
      intro={project?.summary ?? 'A pipeline for finding unusual changes in astronomical images and showing the evidence for each.'}>
      <p className="section__note">
        <Template show={project?.template} /> Follow one pair of exposures from raw pixels to an interpretation.
        {!standalone && <> The <a href={href('/research/cosmic-sentinel/')}>full laboratory page</a> adds the written method.</>}
      </p>
      {standalone && <h2 className="sr-only">Interactive pipeline</h2>}
      {children}
      <details className="method" open={standalone}>
        <summary>The method in text</summary>
        <ol>{SENTINEL_STAGES.map((s) => <li key={s.id}><h3>{s.title}</h3><p>{s.text}</p><p>{s.scientific}</p></li>)}</ol>
        <h3>What this demonstration cannot show</h3>
        <p>It has no trained model, uses synthetic images with idealised noise and point-spread function, and ranks patches within a single field. It therefore says nothing about completeness, false positive rate or performance on survey data.</p>
      </details>
    </Section>
  );
}

export function Fits({ children }: { children?: ReactNode }) {
  return (
    <Section id="fits" station="sentinel" title="FITS viewer" layout="wide"
      intro="Inspect astronomical images: stretch the display, read pixel values and sky coordinates, and read the header.">
      {children}
      <p className="aside">Supports two-dimensional images in the primary unit or first image extension, with 8, 16 and 32-bit integers and 32 and 64-bit floating point. Coordinates are shown for tangent-plane projections. Tile-compressed files are not supported.</p>
    </Section>
  );
}

export function Models({ children }: { children?: ReactNode }) {
  return (
    <Section id="models" title="Neural constellations" layout="wide" intro="The reference architecture behind Cosmic Sentinel, drawn as layers of linked stars.">
      {children}
    </Section>
  );
}

export function Latent({ children }: { children?: ReactNode }) {
  return (
    <Section id="latent" station="models" title="Latent space" layout="wide" intro="How six kinds of synthetic change arrange themselves when each is described by a handful of filter responses.">
      {children}
    </Section>
  );
}
