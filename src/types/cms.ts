export type ThemeMode = "light" | "dark";

export type ProjectCategory = "rust" | "web" | "ai";

export interface SkillItem {
  name: string;
  slug?: string;
  colorLight?: string;
  colorDark?: string;
  src?: string;
  localSrc?: string;
  localDarkSrc?: string;
  monogram: string;
}

export interface SkillSection {
  category: string;
  items: SkillItem[];
}

export interface HeroContent {
  name: string;
  lead: string;
  ctaLabel: string;
  ctaHref: string;
  cvLabel: string;
  cvUrl: string;
  availability: string;
  location: string;
}

export interface AboutContent {
  heading: string;
  paragraphs: string[];
  documentedRange: string;
}

export interface ApproachHabit {
  num: string;
  title: string;
  description: string;
}

export interface ApproachContent {
  heading: string;
  lead: string;
  habits: ApproachHabit[];
}

export interface ContactLinkItem {
  label: string;
  handle: string;
  href: string;
}

export interface ContactContent {
  heading: string;
  sub: string;
  availability: string;
  location: string;
  links: ContactLinkItem[];
}

export interface SiteSettings {
  hero: HeroContent;
  about: AboutContent;
  skills: {
    heading: string;
    lead: string;
    sections: SkillSection[];
  };
  approach: ApproachContent;
  contact: ContactContent;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  tags: string[];
  status: string;
  year: string;
  category: ProjectCategory;
  image?: string;
  image_alt?: string;
  website_url?: string;
  github_url?: string;
  case_study_slug?: string;
  featured: boolean;
  featured_summary?: string;
  sort_order: number;
  published: boolean;
}

export interface CaseStudyImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface CaseStudyShowcase {
  title: string;
  description: string;
  images: { src: string; alt: string }[];
  featured?: boolean;
}

export interface CaseStudyLink {
  label: string;
  href: string;
}

export interface CaseStudyRecord {
  slug: string;
  name: string;
  eyebrow: string;
  year: string;
  summary: string;
  role: string;
  stack: string[];
  challenge: string;
  approach: string;
  outcome: string;
  images: { src: string; alt: string; caption: string }[];
  showcases?: CaseStudyShowcase[];
  links?: CaseStudyLink[];
  published: boolean;
}

export interface BlogCoverImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface BlogPostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content_md: string;
  cover_image?: string;
  cover_alt?: string;
  cover_images?: BlogCoverImage[];
  tags: string[];
  published: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioSnapshot {
  settings: SiteSettings;
  projects: ProjectRecord[];
  caseStudies: Record<string, CaseStudyRecord>;
  posts: BlogPostRecord[];
}
