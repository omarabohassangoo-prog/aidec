import JSZip from 'jszip';
import mermaid from 'mermaid';
import { FEATURE_GROUPS, GENERATION_STAGES } from '../data/blueprintData';
import {
  ExtractedPrompt,
  GeneratedSections,
  ProjectConfig,
} from '../types/blueprint';
import { extractMermaidDiagrams } from './markdownParser';

export interface ExportZipParams {
  config: ProjectConfig;
  selectedFeatures: string[];
  sections: GeneratedSections;
  prompts: ExtractedPrompt[];
  isDark: boolean;
}

export interface ExportZipResult {
  blob: Blob;
  filename: string;
  fileCount: number;
  diagramCount: number;
  svgCount: number;
}

const STAGE_FILENAMES: Record<string, string> = {
  stage1: '01-architecture-and-standards.md',
  stage2: '02-database-and-crud.md',
  stage3: '03-ui-auth-and-rbac.md',
  stage4: '04-integrations-and-env.md',
  stage5: '05-security-lifecycle-and-prompts.md',
};

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '-');
  return cleaned || 'project-blueprint';
}

export async function exportProjectToZip({
  config,
  selectedFeatures,
  sections,
  prompts,
  isDark,
}: ExportZipParams): Promise<ExportZipResult> {
  const zip = new JSZip();
  let fileCount = 0;

  const projectSlug = sanitizeFilename(config.name || 'project-blueprint');
  const selectedSet = new Set(selectedFeatures);

  // Build selected feature summary
  const selectedLines: string[] = [];
  FEATURE_GROUPS.forEach((group) => {
    const groupItems = group.items.filter((item) => selectedSet.has(item.id));
    if (groupItems.length > 0) {
      selectedLines.push(`### ${group.title}`);
      groupItems.forEach((item) => {
        selectedLines.push(`- **[${item.code}] ${item.name}**: ${item.desc}`);
      });
      selectedLines.push('');
    }
  });

  // 1. Individual stage files
  const stageBodies: string[] = [];
  const stageFilesAdded: string[] = [];
  const stagesFolder = zip.folder('stages');

  for (const stage of GENERATION_STAGES) {
    const content = sections[stage.id]?.trim();
    if (content) {
      const fileName = STAGE_FILENAMES[stage.id] || `${stage.id}.md`;
      stagesFolder?.file(fileName, content);
      stageBodies.push(content);
      stageFilesAdded.push(`stages/${fileName}`);
      fileCount++;
    }
  }

  // 2. Specialized custom documents
  const customDocsList = Object.values(sections.customDocs || {}).filter(
    (doc) => doc?.markdown?.trim()
  );
  const customFilesAdded: string[] = [];
  const docsFolder = customDocsList.length > 0 ? zip.folder('documents') : null;

  for (const doc of customDocsList) {
    const safeId = sanitizeFilename(doc.id);
    const fileName = `${safeId}.md`;
    docsFolder?.file(fileName, doc.markdown);
    stageBodies.push(doc.markdown);
    customFilesAdded.push(`documents/${fileName}`);
    fileCount++;
  }

  // 3. Complete combined blueprint
  if (stageBodies.length > 0) {
    const header = [
      `# الوثيقة الهندسية والمعمارية الشاملة: ${config.name || 'مشروع جديد'}`,
      '',
      `> الحجم: ${config.scale} · التقنية: ${config.lang} · قاعدة البيانات: ${config.db} · الاستضافة: ${config.hosting}`,
      '',
      '---',
      '',
    ].join('\n');
    zip.file('blueprint-complete.md', header + stageBodies.join('\n\n---\n\n'));
    fileCount++;
  }

  // 4. Sequential Build Prompts
  const promptFilesAdded: string[] = [];
  if (prompts.length > 0) {
    const promptsFolder = zip.folder('prompts');
    const allPromptsMd = prompts
      .map((p, idx) => `## ${idx + 1}. ${p.title}\n\n\`\`\`text\n${p.prompt}\n\`\`\``)
      .join('\n\n---\n\n');
    promptsFolder?.file('all-prompts.md', allPromptsMd);
    promptFilesAdded.push('prompts/all-prompts.md');
    fileCount++;

    prompts.forEach((p, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const fname = `prompt-${num}.txt`;
      promptsFolder?.file(fname, p.prompt);
      promptFilesAdded.push(`prompts/${fname}`);
      fileCount++;
    });
  }

  // 5. Extract & render all Mermaid diagrams (.mmd + .svg)
  const allMarkdownText = stageBodies.join('\n\n');
  const rawDiagrams = extractMermaidDiagrams(allMarkdownText);
  // Deduplicate identical diagrams while preserving order
  const uniqueDiagrams = Array.from(new Set(rawDiagrams));
  const diagramFilesAdded: string[] = [];
  let svgCount = 0;

  if (uniqueDiagrams.length > 0) {
    const diagramsFolder = zip.folder('diagrams');
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose',
      fontFamily: 'Tajawal, sans-serif',
    });

    for (let i = 0; i < uniqueDiagrams.length; i++) {
      const code = uniqueDiagrams[i];
      const num = String(i + 1).padStart(2, '0');
      const mmdName = `diagram-${num}.mmd`;
      diagramsFolder?.file(mmdName, code);
      diagramFilesAdded.push(`diagrams/${mmdName}`);
      fileCount++;

      try {
        const renderId = `zip_mermaid_${Date.now()}_${i}`;
        const { svg } = await mermaid.render(renderId, code);
        const svgName = `diagram-${num}.svg`;
        diagramsFolder?.file(svgName, svg);
        diagramFilesAdded.push(`diagrams/${svgName}`);
        svgCount++;
        fileCount++;
      } catch {
        // Keep the .mmd source file even if SVG rendering fails for a particular diagram
      }
    }
  }

  // 6. Structured JSON specification
  const structuredJson = JSON.stringify(
    {
      meta: {
        generator: 'AI Blueprint Studio',
        exportedAt: new Date().toISOString(),
      },
      project: config,
      selectedFeatureIds: selectedFeatures,
      architectureSections: sections,
      sequentialPrompts: prompts,
    },
    null,
    2
  );
  zip.file('project-spec.json', structuredJson);
  fileCount++;

  // 7. README.md index
  const readme = [
    `# حزمة التوثيق والمخططات الهندسية: ${config.name || 'مشروع جديد'}`,
    '',
    `- **تاريخ التصدير:** ${new Date().toISOString()}`,
    `- **حجم المشروع:** ${config.scale}`,
    `- **التقنية البرمجية:** ${config.lang}`,
    `- **المعمارية:** ${config.arch}`,
    `- **قاعدة البيانات:** ${config.db}`,
    `- **الاستضافة:** ${config.hosting}`,
    `- **المعايير العالمية:** ${config.standards}`,
    `- **التشريعات الملزمة:** ${config.laws}`,
    '',
    '## وصف المشروع',
    config.desc || '-',
    '',
    '## محتويات الحزمة',
    ...(stageBodies.length > 0 ? ['- `blueprint-complete.md` — الوثيقة الشاملة المجمعة'] : []),
    '- `project-spec.json` — المواصفات الموحدة بصيغة JSON',
    ...stageFilesAdded.map((f) => `- \`${f}\``),
    ...customFilesAdded.map((f) => `- \`${f}\``),
    ...promptFilesAdded.map((f) => `- \`${f}\``),
    ...diagramFilesAdded.map((f) => `- \`${f}\``),
    '',
    '## المتطلبات الهندسية المفعلة',
    ...selectedLines,
  ].join('\n');

  zip.file('README.md', readme);
  fileCount++;

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    blob,
    filename: `${projectSlug}-blueprints-package.zip`,
    fileCount,
    diagramCount: uniqueDiagrams.length,
    svgCount,
  };
}
