/** `template: true` marks an entry that is waiting for real content. It is labelled on the site. */
export interface Templated { template?: boolean }

export interface Link { label: string; url: string }

export interface Profile extends Templated {
  name: string;
  role: string;
  affiliation: string;
  location: string;
  headline: string;
  introduction: string;
  /** Full professional summary, printed on the CV. */
  summary: string;
  about: string[];
  interests: string[];
  principles: { title: string; text: string }[];
  coursework: string[];
  activities: { title: string; text: string }[];
  email: string;
  links: Link[];
  /** File inside /public, for example 'cv.pdf'. Leave empty to offer printing only. */
  cvPdf: string;
}

/** Stellar spectral classes give each research area a stable colour. */
export type SpectralClass = 'B' | 'F' | 'G' | 'M';

export interface ResearchArea extends Templated {
  id: string;
  name: string;
  spectral: SpectralClass;
  summary: string;
  questions: string[];
  methods: string[];
}

export type ProjectStatus = 'design' | 'active' | 'completed' | 'released';

export interface Project extends Templated {
  id: string;
  title: string;
  areaIds: string[];
  /** Leave out if you would rather not state one. */
  status?: ProjectStatus;
  summary: string;
  description: string[];
  /** Drawn as planets around the project's star. */
  components: { name: string; role: string }[];
  skillIds: string[];
  links: Link[];
  flagship?: boolean;
}

export type PublicationType = 'journal' | 'conference' | 'preprint' | 'thesis' | 'manuscript' | 'in-preparation';

export interface Publication extends Templated {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string;
  type: PublicationType;
  /** Where the work stands, for example 'Accepted' or 'Submitted'. */
  status?: string;
  areaIds: string[];
  projectIds: string[];
  doi?: string;
  arxiv?: string;
  url?: string;
  abstract?: string;
}

export interface Skill { id: string; name: string; note: string }
export interface SkillCluster extends Templated { id: string; name: string; summary: string; skills: Skill[] }

export interface Appointment extends Templated {
  id: string;
  role: string;
  organisation: string;
  period: string;
  location: string;
  summary: string;
  contributions: string[];
  areaIds: string[];
}

export interface Education extends Templated {
  id: string;
  degree: string;
  institution: string;
  period: string;
  detail: string;
}

export type Track = 'education' | 'research' | 'engineering';

export interface Milestone extends Templated {
  id: string;
  /** 'YYYY' or 'YYYY-MM'. Null for milestones that do not have a date yet. */
  date: string | null;
  track: Track;
  title: string;
  summary: string;
}
