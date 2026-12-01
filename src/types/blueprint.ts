export type StageId = 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'stage5';

export type OutputTab = 'preview' | 'prompts' | 'diagrams' | 'markdown' | 'json';

export type SectionFilter = 'all' | StageId | `doc:${string}`;

export type GenerationMode = StageId | 'promptsOnly' | 'customDoc';

export interface FeatureItem {
  id: string;
  code: string;
  name: string;
  desc: string;
}

export interface FeatureGroup {
  id: string;
  title: string;
  iconKey: 'desktop' | 'plug' | 'sliders' | 'database' | 'rocket';
  items: FeatureItem[];
}

export interface GenerationStage {
  id: StageId;
  shortTitle: string;
  fullTitle: string;
  iconKey: 'sitemap' | 'database' | 'users' | 'plug' | 'rocket';
}

export interface DocumentTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
}

export interface CustomGeneratedDoc {
  id: string;
  title: string;
  markdown: string;
  updatedAt: string;
}

export interface ProjectPreset {
  title: string;
  scale: string;
  lang: string;
  arch: string;
  db: string;
  hosting: string;
  desc: string;
}

export interface ProjectConfig {
  name: string;
  desc: string;
  scale: string;
  lang: string;
  arch: string;
  db: string;
  hosting: string;
  standards: string;
  laws: string;
}

export interface ExtractedPrompt {
  step: number;
  title: string;
  prompt: string;
}

export interface GeneratedSections {
  stage1: string;
  stage2: string;
  stage3: string;
  stage4: string;
  stage5: string;
  customDocs: Record<string, CustomGeneratedDoc>;
}

export interface SavedBlueprint {
  id: string;
  savedAt: string;
  config: ProjectConfig;
  selectedFeatures: string[];
  sections: GeneratedSections;
  prompts: ExtractedPrompt[];
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
