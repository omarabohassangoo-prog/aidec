import { ExtractedPrompt, GeneratedSections, GenerationMode } from '../types/blueprint';

const CODE_LANG_BLOCKLIST = new Set([
  'mermaid',
  'sql',
  'json',
  'yaml',
  'yml',
  'ts',
  'tsx',
  'typescript',
  'js',
  'jsx',
  'javascript',
  'bash',
  'sh',
  'shell',
  'env',
  'dotenv',
  'ini',
  'css',
  'html',
  'xml',
  'dockerfile',
  'prisma',
  'python',
  'php',
  'csharp',
]);

export function extractPromptsFromMarkdown(mdText: string): ExtractedPrompt[] {
  // 1. Prefer explicit ```prompt blocks (strictly isolated)
  const strictRegex = /```prompt\s*\n([\s\S]*?)```/gi;
  const strictMatches: ExtractedPrompt[] = [];
  let match: RegExpExecArray | null;
  let idx = 1;

  while ((match = strictRegex.exec(mdText)) !== null) {
    const content = match[1].trim();
    if (content.length > 30) {
      strictMatches.push({
        step: idx,
        title: `الخطوة ${idx}: أمر البناء التسلسلي`,
        prompt: content,
      });
      idx++;
    }
  }

  if (strictMatches.length > 0) {
    return strictMatches;
  }

  // 2. Fallback heuristic: only ```text, ```markdown, or untagged blocks that are not code/diagrams
  const fallbackRegex = /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;
  const fallbackMatches: ExtractedPrompt[] = [];
  idx = 1;

  while ((match = fallbackRegex.exec(mdText)) !== null) {
    const lang = (match[1] || '').trim().toLowerCase();
    const content = match[2].trim();

    if (lang && CODE_LANG_BLOCKLIST.has(lang)) {
      continue;
    }

    const looksLikeDiagramOrEnv =
      content.startsWith('erDiagram') ||
      content.startsWith('flowchart') ||
      content.startsWith('graph ') ||
      content.startsWith('sequenceDiagram') ||
      content.startsWith('classDiagram') ||
      content.startsWith('C4Context') ||
      /^[A-Z0-9_]+=/m.test(content);

    if (content.length > 80 && !looksLikeDiagramOrEnv) {
      fallbackMatches.push({
        step: idx,
        title: `الخطوة ${idx}: أمر البناء التسلسلي`,
        prompt: content,
      });
      idx++;
    }
  }

  return fallbackMatches;
}

export function sanitizeMermaidCode(rawCode: string): string {
  let code = rawCode
    .replace(/\r\n/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();

  const lines = code.split('\n');
  const firstLine = (lines[0] || '').trim();

  if (firstLine.startsWith('erDiagram')) {
    return lines
      .map((line, i) => {
        if (i === 0) return line;
        const trimmed = line.trim();
        // Skip relationship lines (contain -- or ..) or braces
        if (
          !trimmed ||
          trimmed.includes('{') ||
          trimmed.includes('}') ||
          trimmed.includes('--') ||
          trimmed.includes('..') ||
          trimmed.startsWith('%%')
        ) {
          return line;
        }
        // Fix field types with parentheses like varchar(255) or decimal(10,2) -> single token
        return line.replace(
          /^(\s*)([A-Za-z_][A-Za-z0-9_]*)\([^)]*\)\s+/,
          '$1$2 '
        );
      })
      .join('\n');
  }

  return code;
}

export function extractMermaidDiagrams(mdText: string): string[] {
  const mermaidRegex = /```mermaid\s*\n([\s\S]*?)```/gi;
  const diagrams: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = mermaidRegex.exec(mdText)) !== null) {
    const code = sanitizeMermaidCode(match[1]);
    if (code) {
      diagrams.push(code);
    }
  }

  return diagrams;
}

function summarizeMarkdownSection(label: string, md: string, maxChars: number): string {
  if (!md.trim()) return '';
  const lines = md.split('\n');
  const importantLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('#') ||
      trimmed.startsWith('|') ||
      trimmed.startsWith('erDiagram') ||
      /^[A-Z][A-Z0-9_]{2,}\s*\{/.test(trimmed) ||
      /^[A-Z][A-Z0-9_]{2,}\s*=/.test(trimmed) ||
      trimmed.startsWith('POST ') ||
      trimmed.startsWith('GET ') ||
      trimmed.startsWith('PUT ') ||
      trimmed.startsWith('DELETE ') ||
      trimmed.startsWith('- **')
    ) {
      importantLines.push(line);
    }
  }

  const digest = importantLines.join('\n').trim() || md.slice(0, maxChars);
  return `[${label}]\n${digest.slice(0, maxChars)}`;
}

export function buildPriorContextSummary(
  sections: GeneratedSections,
  targetMode: GenerationMode
): string {
  const order: Array<{ key: 'stage1' | 'stage2' | 'stage3' | 'stage4'; label: string }> = [
    { key: 'stage1', label: 'مخرجات المرحلة 1 (المعمارية والمجلدات)' },
    { key: 'stage2', label: 'مخرجات المرحلة 2 (الجداول والعلاقات والـ CRUD)' },
    { key: 'stage3', label: 'مخرجات المرحلة 3 (الواجهات والمصادقة والصلاحيات)' },
    { key: 'stage4', label: 'مخرجات المرحلة 4 (الخدمات الخارجية و .env)' },
  ];

  const stopIndexMap: Record<GenerationMode, number> = {
    stage1: 0,
    stage2: 1,
    stage3: 2,
    stage4: 3,
    stage5: 4,
    promptsOnly: 4,
    customDoc: 4,
  };

  const limit = stopIndexMap[targetMode] ?? 4;
  const parts: string[] = [];

  for (let i = 0; i < limit; i++) {
    const item = order[i];
    const content = sections[item.key];
    if (content && content.trim()) {
      parts.push(summarizeMarkdownSection(item.label, content, 2600));
    }
  }

  return parts.join('\n\n').slice(0, 11000);
}
