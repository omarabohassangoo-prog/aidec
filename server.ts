import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const ALLOWED_MODES = new Set([
  'stage1',
  'stage2',
  'stage3',
  'stage4',
  'stage5',
  'promptsOnly',
  'customDoc',
]);
const MAX_NAME_LEN = 200;
const MAX_DESC_LEN = 6000;
const MAX_FIELD_LEN = 1000;
const MAX_FEATURES_LEN = 12000;
const MAX_PRIOR_CONTEXT_LEN = 14000;
const MAX_MERMAID_LEN = 12000;

interface GenerateRequestBody {
  mode: 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'stage5' | 'promptsOnly' | 'customDoc';
  documentTemplateId?: string;
  documentTemplateTitle?: string;
  customInstructions?: string;
  priorContext?: string;
  selectedFeatureIds?: string[];
  project: {
    name: string;
    desc: string;
    scale: string;
    lang: string;
    arch: string;
    db: string;
    hosting: string;
    standards: string;
    laws: string;
  };
  activeFeaturesText: string;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getSelectedSet(body: GenerateRequestBody): Set<string> {
  if (Array.isArray(body.selectedFeatureIds) && body.selectedFeatureIds.length > 0) {
    return new Set(body.selectedFeatureIds);
  }
  const parsed = new Set<string>();
  const matches = body.activeFeaturesText.matchAll(/\[(\d{2})\]/g);
  for (const m of matches) {
    parsed.add(`f${m[1]}`);
  }
  return parsed;
}

const MERMAID_CONTRACT = `
قواعد الصياغة الصارمة لمخططات Mermaid (إلزامي 100% لمنع أي خطأ تصيير):
1. في مخطط العلاقات (erDiagram):
   - أسماء الكيانات/الجداول بالإنجليزية الكبيرة فقط بدون مسافات أو شرطات (مثل: USERS, ORDER_ITEMS).
   - نوع كل عمود يجب أن يكون كلمة إنجليزية مفردة بدون أقواس أو فواصل إطلاقاً: استخدم string, int, bigint, decimal, boolean, datetime, json, text, uuid — يُمنع منعاً باتاً كتابة varchar(255) أو decimal(10,2).
   - اسم العمود بالإنجليزية بدون مسافات (snake_case) متبوعاً اختيارياً بـ PK أو FK أو UK فقط.
2. في مخططات التدفق (flowchart TB / LR) والتسلسل (sequenceDiagram):
   - أي نص عربي أو نص يحتوي على مسافات أو أقواس () أو / يجب إحاطته بعلامتي تنصيص مزدوجتين هكذا: A["نص عربي (توضيح)"].
   - استخدم معرفات عقد إنجليزية بسيطة فقط (مثل: Client, ApiGateway, AuthSvc, MainDB).
   - يُمنع استخدام علامة التنصيص المزدوجة " داخل النص نفسه أو وضع فاصلة منقوطة غير مبررة.
3. ضع كل مخطط داخل بلوك \`\`\`mermaid مستقل وكامل.`;

const ANTI_TRUNCATION_AND_VERIFICATION = `
قواعد الجودة الصارمة ومنع الاختصار:
- يُمنع استخدام عبارات الاختصار أو التأجيل مثل: "// باقي الحقول", "... إلخ", "يتم تكرار نفس النمط", أو "TODO". اكتب جميع الجداول والمسارات والمتغيرات كاملة.
- التزم حصراً بالبنود الهندسية المفعلة في <selected_features> ولا تقم بتوليد جداول أو خدمات أو مفاتيح .env لمتطلبات لم يحددها المستخدم.
- حافظ على تطابق تام في أسماء الجداول/المجموعات، مسارات الـ API، الأدوار، ومتغيرات البيئة مع ما ورد في <prior_architecture_context> إن وُجد.
- قبل كتابة الإخراج النهائي، تحقق ذاتياً من: (1) صحة صياغة كل بلوك \`\`\`mermaid، (2) مطابقة نوع قاعدة البيانات المختارة (علائقية SQL أم وثائقية NoSQL)، (3) عدم وجود تناقض بين النص والجداول.`;

function buildPrompts(body: GenerateRequestBody): {
  systemInstruction: string;
  userPrompt: string;
  thinkingLevel: ThinkingLevel;
} {
  const {
    mode,
    project,
    activeFeaturesText,
    documentTemplateId,
    documentTemplateTitle,
    customInstructions,
    priorContext,
  } = body;

  const selected = getSelectedSet(body);
  const has = (id: string) => selected.has(id);
  const isNoSQL = /mongodb|firebase|nosql/i.test(project.db);

  const baseContext = `
<project_specification>
- اسم المشروع: ${project.name}
- الوصف التفصيلي: ${project.desc}
- حجم المشروع المستهدف: ${project.scale}
- لغة ونوع البرمجة: ${project.lang}
- المعمارية البرمجية: ${project.arch}
- قاعدة البيانات المختارة: ${project.db} (${isNoSQL ? 'قاعدة وثائقية NoSQL' : 'قاعدة علائقية SQL'})
- الاستضافة والبنية التحتية: ${project.hosting}
- المعايير العالمية: ${project.standards}
- القوانين والتشريعات الملزمة: ${project.laws}
</project_specification>

<selected_features>
${activeFeaturesText}
</selected_features>
${
  priorContext && priorContext.trim()
    ? `
<prior_architecture_context>
يجب البناء على هذه الأسماء والقرارات المعمارية السابقة دون تغييرها أو التناقض معها:
${priorContext.trim()}
</prior_architecture_context>`
    : ''
}
`;

  if (mode === 'promptsOnly') {
    return {
      thinkingLevel: ThinkingLevel.MEDIUM,
      systemInstruction: `أنت خبير هندسة الأوامر (Prompt Engineer) وكبير مهندسي البرمجيات.
مهمتك توليد أوامر بناء تسلسلية دقيقة باللغة العربية الفصحى مع المصطلحات التقنية الإنجليزية القياسية.
${ANTI_TRUNCATION_AND_VERIFICATION}
قاعدة وسم الأوامر الحصرية: ضع كل أمر بناء داخل بلوك كود موسوم بـ \`\`\`prompt ... \`\`\` حصراً، ولا تستخدم الوسم \`\`\`prompt لأي أمثلة جانبية.`,
      userPrompt: `${baseContext}

أنشئ 6 أوامر بناء متسلسلة تغطي دورة البناء الكاملة بناءً فقط على البنود المفعلة في <selected_features> والسياق السابق:
- Prompt 1: تهيئة المشروع باللغة والمعمارية المختارة، الإعدادات، ملف .env، وبنية قاعدة البيانات الكاملة (${isNoSQL ? 'Schemas/Collections' : 'Tables/Migrations'}).
- Prompt 2: ${has('f04') || has('f05') || has('f06') ? 'نظام المصادقة والأدوار والصلاحيات والقائمة الجانبية الديناميكية حسب البنود المفعلة.' : 'بنية التوجيه الأساسية ومسارات التطبيق وهيكلة الجلسات.'}
- Prompt 3: ${has('f24') || has('f25') ? 'محرك CRUD المتقدم (Pagination, Limit, Next/Back) وتخصيص مظهر الحقول (CRUD Look Fields).' : 'عمليات إدارة البيانات الأساسية والنماذج.'}
- Prompt 4: ${has('f01') || has('f02') || has('f03') ? 'الصفحات العامة الديناميكية وتدفق بياناتها ولوحة تحكم المدير (CMS).' : 'صفحات التطبيق الأساسية وتجربة المستخدم.'}
- Prompt 5: التكاملات الخارجية والخدمات المفعلة فقط في <selected_features> (تجاهل أي خدمة غير محددة).
- Prompt 6: ${has('f26') ? 'الأداء والحماية، ' : ''}${has('f07') ? 'التجاوب الشامل، ' : ''}${has('f08') || has('f09') ? 'تعدد الأنماط واللغات، ' : ''}والاختبارات الشاملة وجودة التسليم.

تأكد أن كل أمر داخل \`\`\`prompt ... \`\`\` مكتمل وقابل للتنفيذ فوراً دون إحالة إلى اختصارات.`,
    };
  }

  if (mode === 'customDoc') {
    const templateFocusMap: Record<string, string> = {
      srs: 'وثيقة المتطلبات البرمجية الشاملة (IEEE-830 SRS) وتشمل: نطاق النظام، أصحاب المصلحة، المتطلبات الوظيفية المفصلة للبنود المفعلة فقط، المتطلبات غير الوظيفية، حالات الاستخدام (Use Cases)، ومصفوفة التتبع.',
      erd_sql: isNoSQL
        ? `مخطط الكيانات والعلاقات (Mermaid erDiagram) + مخططات المجموعات الكاملة (Collections / Schemas / Validation / Indexes / Seed Data) المتوافقة حصراً مع (${project.db}). لا تكتب أوامر SQL علائقية لقاعدة NoSQL.`
        : `مخطط العلاقات الكامل (Mermaid erDiagram) + سكريبت SQL DDL متكامل متوافق مع (${project.db}) يتضمن جميع الجداول، المفاتيح الأساسية والأجنبية، الفهارس، القيود، والبيانات الأولية (Seed Data).`,
      openapi:
        'توثيق واجهات البرمجة (OpenAPI 3.1 Specification) بصيغة YAML كاملة وصحيحة تشمل جميع المسارات الفعلية، الـ Schemas، الاستجابات، وأنظمة الحماية.',
      sequence:
        'حزمة مخططات Mermaid الهندسية (Sequence Diagrams & Flowcharts) تغطي التدفقات الأساسية للبنود المفعلة فقط في المشروع، مع الالتزام الكامل بقواعد صياغة Mermaid.',
      security_audit: `وثيقة الفحص الأمني وخطة الاختبار (Security & QA Plan) وتشمل تطبيق (${project.standards}) و(${project.laws})، فحص ثغرات OWASP Top 10، مصفوفة اختبارات الوحدة والتكامل وE2E، وحالات الاختبار الحدية.`,
      deployment_runbook: `دليل النشر والتثبيت والتدريب (Deployment & Handover Runbook) متوافق مع (${project.hosting}) ويشمل: إعداد الحاويات/البيئة، خط أنابيب CI/CD، النسخ الاحتياطي، وخطة تثبيت النظام وتدريب فريق العميل.`,
    };

    const focusDesc =
      (documentTemplateId && templateFocusMap[documentTemplateId]) ||
      `وثيقة هندسية متخصصة بعنوان: ${documentTemplateTitle || 'مستند تقني شامل'}`;

    return {
      thinkingLevel: ThinkingLevel.HIGH,
      systemInstruction: `أنت كبير مهندسي البرمجيات ومؤلف وثائق هندسية ومخططات معمارية محترف.
اكتب وثيقة تنفيذية كاملة وعميقة باللغة العربية (مع كتابة الأكواد والجداول والمسارات ومخططات Mermaid بالإنجليزية التقنية القياسية).
${MERMAID_CONTRACT}
${ANTI_TRUNCATION_AND_VERIFICATION}`,
      userPrompt: `${baseContext}

المطلوب إنتاج الوثيقة التالية بدقة وشمولية كاملة للبنود المفعلة فقط:
${focusDesc}

${customInstructions?.trim() ? `<engineer_notes>\n${customInstructions.trim()}\n</engineer_notes>` : ''}`,
    };
  }

  // Dynamic Stage 2 builder (SQL vs NoSQL + CRUD toggles)
  const stage2CrudParts: string[] = [];
  if (has('f24')) {
    stage2CrudParts.push(
      '- **تقنية CRUD مع الترقيم والتنقل (Pagination, Limit, Next/Back)**: تصميم واجهة API موحدة تدعم `page`, `limit`, `next_cursor/prev_cursor`, `search`, `sort_by`, `sort_order`, `filters` مع هيكل JSON Response Envelope قياسي.'
    );
  }
  if (has('f25')) {
    stage2CrudParts.push(
      '- **تقنية تخصيص ومظهر الحقول (CRUD Look Fields Metadata)**: تصميم مخطط تعريفي يحدد لكل حقل في الجداول والنماذج نوع العرض (`badge`, `image`, `currency`, `relation_lookup`, `boolean_switch`, `date_relative`)، إمكانية التعديل المباشر، الظهور حسب حجم الشاشة، والصلاحية المطلوبة.'
    );
  }

  // Dynamic Stage 3 builder
  const stage3Parts: string[] = [];
  if (has('f01') || has('f02') || has('f03')) {
    stage3Parts.push(
      `1. **هندسة الصفحات العامة وتدفق البيانات (Public Pages & CMS)**: قائمة الصفحات العامة للمشروع، ${has('f02') ? 'آلية تدفق البيانات الديناميكي من قاعدة البيانات، ' : ''}${has('f03') ? 'وواجهة تحكم المدير لتعديل محتوى الصفحات العامة ديناميكياً دون تعديل الكود.' : ''}`
    );
  }
  if (has('f04')) {
    stage3Parts.push(
      '2. **نظام المصادقة المتكامل (Authentication Flow)**: مسارات التسجيل، الدخول، استعادة كلمة المرور، التحقق الثنائي 2FA، إدارة الجلسات، مع مخطط تسلسل (Mermaid `sequenceDiagram`).'
    );
  }
  if (has('f05') || has('f06')) {
    stage3Parts.push(
      `3. **لوحات التحكم والصلاحيات (Multi-Role Dashboards & RBAC)**: تحديد أدوار المستخدمين في المشروع، ${has('f06') ? 'وجدول تفصيلي لبنية القائمة الجانبية الديناميكية (Dynamic Sidebar) لكل دور مع المسارات والصلاحيات.' : 'وصلاحيات كل لوحة تحكم.'}`
    );
  }
  if (has('f07') || has('f08') || has('f09')) {
    stage3Parts.push(
      `4. **التجربة البصرية واللغات**: ${has('f07') ? 'قواعد التجاوب الشامل (Mobile/Tablet/Desktop)، ' : ''}${has('f08') ? 'تعدد الأنماط (Dark/Light/Brand Themes)، ' : ''}${has('f09') ? 'ونظام تعدد اللغات والاتجاه التلقائي (i18n RTL/LTR).' : ''}`
    );
  }

  // Dynamic Stage 4 builder (only enabled integrations & settings)
  const stage4Services: string[] = [];
  if (has('f10')) stage4Services.push('- **خدمة البريد الإلكتروني (Email)**: إعدادات SMTP/API وقوالب الإشعارات.');
  if (has('f11')) stage4Services.push('- **خدمة الرسائل النصية (SMS Gateway)**: إرسال رموز OTP والتنبيهات.');
  if (has('f12')) stage4Services.push('- **خدمة واتساب (WhatsApp Business API)**: ربط القوالب المعتمدة والإشعارات الفورية.');
  if (has('f13')) stage4Services.push('- **بوابات الدفع الإلكتروني (PayPal & Gateways)**: دورة الدفع، Webhooks، الفواتير، والاسترجاع.');
  if (has('f14')) stage4Services.push('- **خدمة رفع وتنزيل وإدارة الملفات (Storage & CDN)**: التحقق الآمن، الضغط، وتوليد الروابط.');
  if (has('f15')) stage4Services.push('- **تحليلات Google وتتبع الزوار (GA4 & Search Console)**: ربط التتبع والأحداث.');
  if (has('f16')) stage4Services.push('- **إدارة إعلانات Google AdSense**: التحكم بمواضع الوحدات وتفعيلها ديناميكياً.');

  const stage4Settings: string[] = [];
  if (has('f18')) stage4Settings.push('- **نظام إعدادات النظام الشامل (System Settings Engine)**: لوحة تحكم لتفعيل/تعطيل الميزات والتحكم في سلوك النظام.');
  if (has('f19')) stage4Settings.push('- **إعدادات الهوية وتحسين محركات البحث (SEO)**: اسم المشروع، الشعار، Meta Tags، Sitemap، وRobots.txt.');
  if (has('f20')) stage4Settings.push('- **إدارة مفاتيح الخدمات وملف (.env)**: ملف `.env.example` كامل ومنظم للخدمات المفعلة أعلاه فقط، وآلية تشفير المفاتيح المخزنة.');

  const stageInstructions: Record<string, string> = {
    stage1: `${baseContext}
المطلوب في **المرحلة 1 (الرؤية المعمارية والبنية التحتية والمعايير)**:
1. **ملخص الرؤية المعمارية**: كيف تتناسب معمارية (${project.arch}) وحجم (${project.scale}) مع طبيعة المشروع${has('f31') ? ' والأنماط المخصصة لحجمه' : ''}.
${has('f23') ? '2. **فصل الطبقات (Frontend / Backend / Database Separation)**: تدفق البيانات وحدود المسؤوليات بين الطبقات.' : '2. **تدفق العمل العام للنظام**.'}
3. **هيكل المجلدات والملفات (Project Directory Structure)**: شجرة كاملة للمشروع بلغة (${project.lang}) تعكس فقط الوحدات المفعلة في <selected_features>.
4. **مخطط المعمارية الشامل (Mermaid Architecture Diagram)**: كود \`\`\`mermaid (\`flowchart TB\`) يوضح اتصال المستخدمين، الواجهات، الخادم، القاعدة، والخدمات المفعلة فقط.
5. **المعايير العالمية والقوانين الملزمة**: جدول يوضح آلية التطبيق التقني لمعايير (${project.standards}) وتشريعات (${project.laws}).
${has('f32') ? '6. **معايير الأصول الرقمية (Digital Assets)**: مواصفات الأيقونات (SVG/Lucide)، الصور (WebP/AVIF)، والخطوط (WOFF2).' : ''}
${has('f17') ? '7. **المكتبات الخارجية الداعمة (3rd-Party Packages)**: الحزم البرمجية اللازمة مع سبب اختيار كل حزمة.' : ''}`,

    stage2: `${baseContext}
المطلوب في **المرحلة 2 (هندسة البيانات وتقنيات الـ CRUD)**:
1. **تصميم بنية البيانات الكاملة (${project.db})**:
   - ${isNoSQL ? 'صمم المجموعات (Collections) والوثائق (Document Schemas) لكل وحدة مفعلة في المشروع مع أنواع الحقول والمرجعيات (References/Embedded).' : 'صمم جميع الجداول العلائقية المطلوبة للوحدات المفعلة في المشروع مع اسم العمود، نوع البيانات، القيود (PK, FK, Unique)، والوصف.'}
${has('f21') ? '2. **مخطط العلاقات (Mermaid ERD)**: كود ```mermaid (`erDiagram`) يوضح جميع الكيانات والعلاقات بأسماء إنجليزية كبيرة وبأنواع حقول كلمة واحدة فقط (مثل `string`, `int`, `boolean`, `datetime`).' : ''}
${has('f22') ? `3. **الفهارس والاستعلامات الجوهرية**: ${isNoSQL ? 'تصميم الفهارس (Compound/Text Indexes) وأمثلة استعلامات/تجميعات Aggregation Pipelines محسنة.' : 'تصميم الفهارس (Indexes) وأمثلة استعلامات SQL / ORM محسنة تمنع مشكلة N+1.'}` : ''}
${stage2CrudParts.length > 0 ? `4. **هندسة عمليات الـ CRUD المتقدمة**:\n${stage2CrudParts.join('\n')}` : ''}`,

    stage3: `${baseContext}
المطلوب في **المرحلة 3 (الواجهات، المصادقة، لوحات التحكم والصلاحيات)**:
${stage3Parts.length > 0 ? stage3Parts.join('\n\n') : 'حدد تجربة المستخدم الأساسية وهيكلة التنقل المناسبة للمشروع.'}`,

    stage4: `${baseContext}
المطلوب في **المرحلة 4 (التكاملات الخارجية، نظام الإعدادات وإدارة البيئة)**:
${stage4Services.length > 0 ? `1. **هندسة الخدمات والتكاملات المفعلة فقط**:\n${stage4Services.join('\n')}` : '1. **ملاحظة التكاملات**: لم يتم تفعيل خدمات تواصل أو دفع خارجية في هذه التهيئة، ركز على طبقة الخدمات الداخلية فقط.'}

${stage4Settings.length > 0 ? `2. **نظام الإعدادات المركزية وملف البيئة**:\n${stage4Settings.join('\n')}` : '2. **ملف البيئة الأساسي**: اكتب ملف `.env.example` بالمتغيرات الأساسية لتشغيل التطبيق وقاعدة البيانات فقط.'}`,

    stage5: `${baseContext}
المطلوب في **المرحلة 5 (الأداء، الحماية، تحليل الفجوات، خطة التسليم وأوامر البناء)**:
${has('f26') ? '1. **هندسة الأداء والحماية والسرعة**: استراتيجيات Caching، ضغط البيانات، الحماية من (XSS, CSRF, SQLi/NoSQLi, Brute Force)، سياسات CORS وRate Limiting.' : '1. **أساسيات استقرار النظام والحماية الأساسية**.'}
${has('f30') ? '2. **تحليل الأخطاء والفجوات والاعتمادية**: مصفوفة المخاطر والحالات الحدية Edge Cases، نظام معالجة الأخطاء الموحد، سجلات التدقيق Audit Logs، وخريطة اعتمادية الوحدات.' : ''}
${has('f27') || has('f28') || has('f29') ? `3. **دورة حياة المشروع والتسليم**: ${has('f27') ? 'مراحل التطوير البرمجي المتسلسلة، ' : ''}${has('f28') ? 'خطة التخطيط والتنفيذ واختبارات الجودة QA، ' : ''}${has('f29') ? 'وخطة النشر والتثبيت للزبون وتدريب فريقه والتسليم النهائي.' : ''}` : ''}
4. **حزمة أوامر البناء الجاهزة (6 Step-by-Step Build Prompts)**:
   - اكتب 6 أوامر بناء متسلسلة ومفصلة تعتمد حصراً على الأسماء الفعلية للجداول/المجموعات والمسارات ومتغيرات \`.env\` من المراحل السابقة.
   - **إلزامي**: ضع كل أمر بناء داخل بلوك كود موسوم بـ \`\`\`prompt ... \`\`\` حصراً (وليس \`\`\`text أو \`\`\`markdown) حتى يتم استخراجها بدقة 100%.`,
  };

  const thinkingByStage: Record<string, ThinkingLevel> = {
    stage1: ThinkingLevel.MEDIUM,
    stage2: ThinkingLevel.HIGH,
    stage3: ThinkingLevel.MEDIUM,
    stage4: ThinkingLevel.MEDIUM,
    stage5: ThinkingLevel.HIGH,
  };

  return {
    thinkingLevel: thinkingByStage[mode] || ThinkingLevel.MEDIUM,
    systemInstruction: `أنت كبير مهندسي البرمجيات (Principal Software Architect) ومصمم أنظمة خبير.
مهمتك إنتاج وثيقة مواصفات هندسية ومعمارية شديدة الدقة والاتساق باللغة العربية (مع كتابة أسماء الجداول، الحقول، المسارات، الأكواد، ومخططات Mermaid باللغة الإنجليزية التقنية القياسية).
${MERMAID_CONTRACT}
${ANTI_TRUNCATION_AND_VERIFICATION}`,
    userPrompt: stageInstructions[mode] || stageInstructions.stage1,
  };
}

async function generateWithRetry(
  systemInstruction: string,
  userPrompt: string,
  thinkingLevel: ThinkingLevel
): Promise<string> {
  const ai = getGenAIClient();
  const delays = [1000, 2000, 4000];

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
        },
      });
      const text = response.text;
      if (!text || !text.trim()) {
        throw new Error('لم يتم استلام محتوى نصي من النموذج.');
      }
      return text;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === 'GEMINI_API_KEY_MISSING') {
        throw err;
      }
      if (attempt === delays.length) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }

  throw new Error('فشل توليد المحتوى بعد عدة محاولات.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      model: GEMINI_MODEL,
    });
  });

  app.post('/api/blueprints/generate', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<GenerateRequestBody>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'تنسيق الطلب غير صالح.' });
        return;
      }

      if (!body.mode || typeof body.mode !== 'string' || !ALLOWED_MODES.has(body.mode)) {
        res.status(400).json({ error: 'نوع المرحلة أو الوثيقة غير صالح.' });
        return;
      }

      const project = body.project;
      if (
        !project ||
        typeof project.name !== 'string' ||
        typeof project.desc !== 'string' ||
        !project.name.trim() ||
        !project.desc.trim()
      ) {
        res.status(400).json({ error: 'اسم المشروع والوصف مطلوبان لإتمام عملية التوليد.' });
        return;
      }

      if (project.name.length > MAX_NAME_LEN || project.desc.length > MAX_DESC_LEN) {
        res.status(400).json({ error: 'تجاوز اسم المشروع أو الوصف الحد المسموح للطول.' });
        return;
      }

      const stringFields = [
        project.scale,
        project.lang,
        project.arch,
        project.db,
        project.hosting,
        project.standards,
        project.laws,
        body.customInstructions,
        body.documentTemplateTitle,
      ];
      if (
        stringFields.some(
          (val) => val !== undefined && (typeof val !== 'string' || val.length > MAX_FIELD_LEN)
        )
      ) {
        res.status(400).json({ error: 'أحد الحقول المرسلة غير صالح أو يتجاوز الحد المسموح.' });
        return;
      }

      if (
        typeof body.activeFeaturesText !== 'string' ||
        body.activeFeaturesText.length > MAX_FEATURES_LEN
      ) {
        res.status(400).json({ error: 'قائمة المتطلبات المفعلة غير صالحة أو تتجاوز الحد المسموح.' });
        return;
      }

      if (
        body.priorContext !== undefined &&
        (typeof body.priorContext !== 'string' || body.priorContext.length > MAX_PRIOR_CONTEXT_LEN)
      ) {
        res.status(400).json({ error: 'السياق المعماري السابق يتجاوز الحد المسموح.' });
        return;
      }

      const { systemInstruction, userPrompt, thinkingLevel } = buildPrompts(
        body as GenerateRequestBody
      );
      const markdown = await generateWithRetry(systemInstruction, userPrompt, thinkingLevel);

      res.json({ markdown, mode: body.mode });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'حدث خطأ غير متوقع في الخادم.';
      if (errMsg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error: 'مفتاح GEMINI_API_KEY غير مضبوط في إعدادات البيئة (Settings > Secrets).',
        });
        return;
      }
      console.error('Gemini API Error:', error);
      res.status(500).json({
        error: `تعذر إتمام التوليد عبر Gemini API: ${errMsg}`,
      });
    }
  });

  app.post('/api/blueprints/repair-mermaid', async (req: Request, res: Response) => {
    try {
      const { code, errorMessage } = (req.body || {}) as {
        code?: unknown;
        errorMessage?: unknown;
      };
      if (typeof code !== 'string' || !code.trim() || code.length > MAX_MERMAID_LEN) {
        res.status(400).json({ error: 'كود مخطط Mermaid غير صالح.' });
        return;
      }

      const safeErr =
        typeof errorMessage === 'string' ? errorMessage.slice(0, 600) : 'Syntax error';

      const repairedRaw = await generateWithRetry(
        `أنت خبير صياغة مخططات Mermaid. مهمتك تصحيح خطأ الصياغة وإرجاع كود Mermaid صحيح 100% فقط داخل بلوك \`\`\`mermaid ... \`\`\` دون أي شرح إضافي.\n${MERMAID_CONTRACT}`,
        `أصلح خطأ الصياغة التالي في كود Mermaid مع الحفاظ على جميع العقد والعلاقات:\n\n<mermaid_error>\n${safeErr}\n</mermaid_error>\n\n<broken_mermaid>\n${code}\n</broken_mermaid>`,
        ThinkingLevel.LOW
      );

      const match = /```mermaid\s*\n([\s\S]*?)```/i.exec(repairedRaw);
      const repairedCode = (match ? match[1] : repairedRaw).trim();

      res.json({ code: repairedCode });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'تعذر إصلاح المخطط.';
      res.status(500).json({ error: errMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
