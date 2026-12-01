import {
  DocumentTemplate,
  FeatureGroup,
  GenerationStage,
  ProjectConfig,
  ProjectPreset,
} from '../types/blueprint';

export const DEFAULT_PROJECT_CONFIG: ProjectConfig = {
  name: '',
  desc: '',
  scale: 'مشروع متوسط (SME / Growth)',
  lang: 'TypeScript + React (TS / TSX) - Next.js Fullstack',
  arch: 'Modular Monolith (متجانسة معيارية قابلة للتوسع)',
  db: 'PostgreSQL (علائقية متقدمة مع JSONB)',
  hosting: 'Cloud VPS / Docker Containers (AWS / DigitalOcean)',
  standards: 'OWASP Top 10, ISO/IEC 27001, WCAG 2.1 AA, REST/OpenAPI 3.1',
  laws: 'GDPR حماية البيانات، PCI-DSS للمدفوعات، قوانين التجارة الإلكترونية المحلية',
};

export const SCALE_OPTIONS = [
  { value: 'مشروع صغير (MVP / Startup)', label: 'صغير (MVP)' },
  { value: 'مشروع متوسط (SME / Growth)', label: 'متوسط (SME)' },
  { value: 'مشروع كبير (Enterprise)', label: 'كبير (Enterprise)' },
  { value: 'مشروع عملاق (Hyperscale / Multi-Tenant)', label: 'عملاق (Hyperscale)' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'TypeScript + React (TS / TSX) - Next.js Fullstack', label: 'TypeScript / TSX (Next.js / React)' },
  { value: 'TypeScript (Node.js / NestJS) + React (TSX)', label: 'TypeScript (NestJS + React TSX)' },
  { value: 'JavaScript (ES6+) + Vue.js / Express', label: 'JavaScript (Vue + Express)' },
  { value: 'PHP 8.3 (Laravel) + Blade / Inertia TSX', label: 'PHP (Laravel + Inertia TSX)' },
  { value: 'Python (FastAPI / Django) + React TSX', label: 'Python (FastAPI + React TSX)' },
  { value: 'C# (.NET 8) + Angular / Blazor', label: 'C# (.NET 8 + Angular)' },
];

export const ARCHITECTURE_OPTIONS = [
  { value: 'Modular Monolith (متجانسة معيارية قابلة للتوسع)', label: 'Modular Monolith (معيارية)' },
  { value: 'Clean Architecture / Hexagonal (المعمارية النظيفة)', label: 'Clean Architecture (نظيفة)' },
  { value: 'Microservices (الخدمات المصغرة الموزعة)', label: 'Microservices (خدمات مصغرة)' },
  { value: 'Serverless Event-Driven (بدون خادم موجهة بالأحداث)', label: 'Serverless Event-Driven' },
  { value: 'Multi-Tenant SaaS Architecture (متعددة المستأجرين)', label: 'Multi-Tenant SaaS' },
];

export const DATABASE_OPTIONS = [
  { value: 'PostgreSQL (علائقية متقدمة مع JSONB)', label: 'PostgreSQL' },
  { value: 'MySQL 8 / MariaDB (علائقية قياسية)', label: 'MySQL 8 / MariaDB' },
  { value: 'MongoDB (وثائقية NoSQL)', label: 'MongoDB (NoSQL)' },
  { value: 'Supabase / Firebase (سحابية فورية)', label: 'Supabase / Firebase' },
  { value: 'SQLite / Turso (خفيفة وموزعة)', label: 'SQLite / Turso' },
  { value: 'Hybrid: PostgreSQL + Redis Cache', label: 'Hybrid (PostgreSQL + Redis)' },
];

export const HOSTING_OPTIONS = [
  { value: 'Cloud VPS / Docker Containers (AWS / DigitalOcean)', label: 'Cloud VPS + Docker' },
  { value: 'Serverless Edge (Vercel / Cloudflare Pages)', label: 'Serverless (Vercel / Cloudflare)' },
  { value: 'Kubernetes Cluster (AWS EKS / GCP GKE)', label: 'Kubernetes (للمشاريع العملاقة)' },
  { value: 'Shared Hosting / cPanel', label: 'استضافة مشتركة (Shared / cPanel)' },
  { value: 'On-Premise / Private Server (خادم محلي للزبون)', label: 'خادم محلي خاص (On-Premise)' },
];

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'group_ui_pages',
    title: '01. الواجهات، الصفحات، المصادقة ولوحات التحكم',
    iconKey: 'desktop',
    items: [
      { id: 'f01', code: '01', name: 'الصفحات العامة (Public Pages)', desc: 'الرئيسية، من نحن، الخدمات، المدونة، الأسعار، اتصل بنا، السياسات.' },
      { id: 'f02', code: '02', name: 'تدفق البيانات الديناميكي للصفحات العامة', desc: 'ربط محتوى الصفحات العامة بقاعدة البيانات تلقائياً حسب نوع المشروع.' },
      { id: 'f03', code: '03', name: 'تحكم المدير في بيانات الصفحات العامة (CMS)', desc: 'واجهة لمدير النظام لتعديل النصوص، الصور، البنرات، والأقسام دون تعديل الكود.' },
      { id: 'f04', code: '04', name: 'صفحات المصادقة المتكاملة (Auth System)', desc: 'تسجيل جديد، دخول، استعادة كلمة المرور، التحقق الثنائي 2FA، وتأكيد البريد/الهاتف.' },
      { id: 'f05', code: '05', name: 'لوحات تحكم متعددة حسب نوع المستخدم والصلاحيات', desc: 'نظام RBAC/ABAC يفصل لوحة المدير العام، المشرفين، الموظفين، والعملاء.' },
      { id: 'f06', code: '06', name: 'القائمة الجانبية الديناميكية حسب الدور (Sidebar)', desc: 'توليد عناصر القائمة الجانبية والمسارات بناءً على صلاحيات الدور الحالي.' },
      { id: 'f07', code: '07', name: 'التجاوب الشامل مع أحجام الشاشات (Responsive)', desc: 'تصميم متكيف بدقة للهاتف (Mobile)، التابلت (Tablet)، والكمبيوتر (Desktop).' },
      { id: 'f08', code: '08', name: 'تعدد الأنماط البصرية (Dark / Light / Brand Themes)', desc: 'دعم الوضع الليلي والنهاري وتخصيص ألوان الهوية البصرية من الإعدادات.' },
      { id: 'f09', code: '09', name: 'تعدد اللغات والاتجاه التلقائي (i18n RTL/LTR)', desc: 'بنية ترجمة متعددة اللغات مع قلب الاتجاه والمحاذاة تلقائياً بين العربية والإنجليزية.' },
    ],
  },
  {
    id: 'group_services',
    title: '02. خدمات التواصل، الدفع، الملفات وتكاملات Google',
    iconKey: 'plug',
    items: [
      { id: 'f10', code: '10', name: 'خدمة إرسال رسائل البريد الإلكتروني (Email)', desc: 'تكامل SMTP / SendGrid / Resend مع قوالب HTML للإشعارات والفواتير.' },
      { id: 'f11', code: '11', name: 'خدمة إرسال الرسائل النصية (SMS Gateway)', desc: 'ربط Twilio / Unifonic لإرسال رموز التحقق OTP والتنبيهات العاجلة.' },
      { id: 'f12', code: '12', name: 'خدمة إرسال رسائل واتساب (WhatsApp API)', desc: 'تكامل WhatsApp Business Cloud API للإشعارات التفاعلية والفواتير.' },
      { id: 'f13', code: '13', name: 'بوابات الدفع الإلكتروني (PayPal & Gateways)', desc: 'تكامل PayPal, Stripe, مدى/تاب مع Webhooks لتأكيد العمليات.' },
      { id: 'f14', code: '14', name: 'خدمة رفع وتنزيل وإدارة الملفات (Storage)', desc: 'رفع آمن، ضغط الصور، روابط مؤقتة، وتخزين محلي أو سحابي S3/R2.' },
      { id: 'f15', code: '15', name: 'تحليلات وتتبع الزوار (Google Analytics & Search Console)', desc: 'تتبع حركة الزوار GA4، الأحداث التحويلية، وفهرسة محركات البحث.' },
      { id: 'f16', code: '16', name: 'إدارة إعلانات Google AdSense وتحقيق الدخل', desc: 'إدارة وحدات الإعلانات الديناميكية ومواضع العرض والتحكم بتفعيلها.' },
      { id: 'f17', code: '17', name: 'المكتبات الخارجية الداعمة (3rd-Party Libraries)', desc: 'تحديد الحزم البرمجية الموثوقة (PDF, Excel, Charts, Date, Validation).' },
    ],
  },
  {
    id: 'group_settings',
    title: '03. نظام الإعدادات المركزية وإدارة البيئة (.env)',
    iconKey: 'sliders',
    items: [
      { id: 'f18', code: '18', name: 'نظام إعدادات النظام الشامل (System Settings)', desc: 'لوحة تحكم مركزية لتفعيل/تعطيل ميزات النظام والتحكم في سلوكه.' },
      { id: 'f19', code: '19', name: 'إعدادات هوية المشروع وتحسين محركات البحث (SEO)', desc: 'إدارة اسم الموقع، الشعار، Meta Tags، Sitemap، وملف Robots.txt ديناميكياً.' },
      { id: 'f20', code: '20', name: 'إعدادات مفاتيح كل خدمة وإدارة ملف (.env)', desc: 'تخزين مشفر لمفاتيح API (الدفع، البريد، واتساب) ومزامنة متغيرات .env بأمان.' },
    ],
  },
  {
    id: 'group_data_crud',
    title: '04. هندسة البيانات، المنطق البرمجي وتقنيات CRUD',
    iconKey: 'database',
    items: [
      { id: 'f21', code: '21', name: 'تصميم الجداول والعلاقات ومخطط ERD الكامل', desc: 'بنية الجداول، أنواع الحقول، المفاتيح الأساسية والأجنبية، والعلاقات.' },
      { id: 'f22', code: '22', name: 'تصميم الفهارس والاستعلامات المحسنة (Indexes & Queries)', desc: 'فهارس البحث، استعلامات الانضمام المعقدة، ومنع اختناقات الأداء N+1.' },
      { id: 'f23', code: '23', name: 'فصل المنطق الخلفي والأمامي وقاعدة البيانات', desc: 'تحديد مسؤوليات Backend APIs و Frontend State وطبقة الوصول للبيانات ORM.' },
      { id: 'f24', code: '24', name: 'تقنية CRUD مع الترقيم والتنقل (Page, Limit, Next/Back)', desc: 'جداول بيانات تدعم Pagination، تحديد عدد السجلات، البحث الفوري، والفرز.' },
      { id: 'f25', code: '25', name: 'تقنية تخصيص ومظهر الحقول (CRUD Look Fields)', desc: 'تحديد نوع عرض كل حقل (Badge, Image, Relation Lookup, Inline Edit, Hide/Show).' },
      { id: 'f26', code: '26', name: 'تقنيات الأداء والحماية والسرعة (Security & Speed)', desc: 'التخزين المؤقت Caching، حماية CSRF/XSS/SQLi، تحديد المعدل Rate Limit.' },
    ],
  },
  {
    id: 'group_lifecycle',
    title: '05. دورة حياة التطوير، الجودة، المعايير والأصول',
    iconKey: 'rocket',
    items: [
      { id: 'f27', code: '27', name: 'مراحل التطوير البرمجي (Development Phases)', desc: 'تقسيم العمل إلى وحدات برمجية متسلسلة قابلة للتنفيذ في بيئات التطوير الذكية.' },
      { id: 'f28', code: '28', name: 'مراحل التخطيط والتنفيذ والاختبار (Planning, Build & QA)', desc: 'منهجية التحليل والبرمجة واختبارات الوحدة والتكامل والأمان قبل النشر.' },
      { id: 'f29', code: '29', name: 'خطة النشر والتثبيت للزبون والتدريب والتسليم', desc: 'إعداد بيئة الإنتاج، تثبيت النظام للعميل، أدلة التشغيل وتدريب الفريق.' },
      { id: 'f30', code: '30', name: 'تحليل الأخطاء والفجوات والاعتمادية (Risks & Dependencies)', desc: 'معالجة الحالات الحدية Edge Cases، سجل الأخطاء، وخريطة اعتمادية الوحدات.' },
      { id: 'f31', code: '31', name: 'المعمارية الخاصة حسب نوع وحجم المشروع', desc: 'تكييف البنية التحتية والأنماط التصميمية لتناسب حجم المشروع المحدد.' },
      { id: 'f32', code: '32', name: 'تحديد معايير الأصول الرقمية (أيقونات، صور، خطوط)', desc: 'اعتماد SVG/Lucide للأيقونات، WebP/AVIF للصور، و WOFF2 للخطوط العربية.' },
    ],
  },
];

export const GENERATION_STAGES: GenerationStage[] = [
  {
    id: 'stage1',
    shortTitle: '1. المعمارية والمعايير',
    fullTitle: 'المرحلة الأولى: الرؤية المعمارية، البنية التقنية، المعايير والقوانين',
    iconKey: 'sitemap',
  },
  {
    id: 'stage2',
    shortTitle: '2. القاعدة والـ CRUD',
    fullTitle: 'المرحلة الثانية: هندسة قواعد البيانات، الجداول، الاستعلامات وتقنيات CRUD المتقدمة',
    iconKey: 'database',
  },
  {
    id: 'stage3',
    shortTitle: '3. الواجهات والصلاحيات',
    fullTitle: 'المرحلة الثالثة: الصفحات العامة، المصادقة، لوحات التحكم والصلاحيات والأصول',
    iconKey: 'users',
  },
  {
    id: 'stage4',
    shortTitle: '4. الخدمات و .env',
    fullTitle: 'المرحلة الرابعة: التكاملات الخارجية (الدفع، البريد، SMS، واتساب، Google) وإدارة .env',
    iconKey: 'plug',
  },
  {
    id: 'stage5',
    shortTitle: '5. الأمان والتسليم والأوامر',
    fullTitle: 'المرحلة الخامسة: الأمان، الأداء، تحليل الفجوات، خطة التنفيذ والتدريب، وأوامر البناء',
    iconKey: 'rocket',
  },
];

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'srs',
    title: 'وثيقة المتطلبات البرمجية (SRS)',
    category: 'التحليل والتوثيق',
    description: 'توليد وثيقة IEEE-830 SRS كاملة تشمل المتطلبات الوظيفية وغير الوظيفية وحالات الاستخدام.',
  },
  {
    id: 'erd_sql',
    title: 'مخطط ERD + سكريبت SQL كامل',
    category: 'قواعد البيانات',
    description: 'توليد مخطط علاقات Mermaid ERD مع أوامر CREATE TABLE والفهارس والقيود جاهزة للتنفيذ.',
  },
  {
    id: 'openapi',
    title: 'توثيق واجهات API (OpenAPI / Swagger)',
    category: 'الواجهات الخلفية',
    description: 'توليد عقد API كامل بصيغة YAML/OpenAPI 3.1 لجميع المسارات والمدخلات والاستجابات.',
  },
  {
    id: 'sequence',
    title: 'مخططات التدفق والتسلسل (Sequence & Flow)',
    category: 'المخططات الهندسية',
    description: 'حزمة مخططات Mermaid شاملة لتدفق المصادقة، الدفع، الإشعارات، ودورة الطلبات.',
  },
  {
    id: 'security_audit',
    title: 'وثيقة الفحص الأمني وخطة الاختبار (QA)',
    category: 'الجودة والأمان',
    description: 'قائمة فحص OWASP Top 10 واختبارات الوحدة والتكامل (Unit/E2E) وحالات الاختبار الحدية.',
  },
  {
    id: 'deployment_runbook',
    title: 'دليل النشر والتثبيت والتدريب (Runbook)',
    category: 'التشغيل والتسليم',
    description: 'ملف Dockerfile، خطوات CI/CD، إعداد الخادم، وخطة تدريب فريق العميل وتسليم النظام.',
  },
];

export const PROJECT_PRESETS: ProjectPreset[] = [
  {
    title: 'منصة تجارة إلكترونية متعددة التجار',
    scale: 'مشروع كبير (Enterprise)',
    lang: 'TypeScript + React (TS / TSX) - Next.js Fullstack',
    arch: 'Modular Monolith (متجانسة معيارية قابلة للتوسع)',
    db: 'Hybrid: PostgreSQL + Redis Cache',
    hosting: 'Cloud VPS / Docker Containers (AWS / DigitalOcean)',
    desc: 'منصة متكاملة للتجارة الإلكترونية تدعم تعدد التجار، إدارة المنتجات والمخزون، سلة المشتريات، الدفع الإلكتروني عبر PayPal وبطاقات الدفع، إشعارات الطلبات عبر واتساب و SMS والبريد، ولوحة تحكم للمدير العام والتجار والعملاء مع تحليلات Google و SEO.',
  },
  {
    title: 'نظام SaaS لإدارة العيادات والمراكز الطبية',
    scale: 'مشروع متوسط (SME / Growth)',
    lang: 'TypeScript (Node.js / NestJS) + React (TSX)',
    arch: 'Multi-Tenant SaaS Architecture (متعددة المستأجرين)',
    db: 'PostgreSQL (علائقية متقدمة مع JSONB)',
    hosting: 'Cloud VPS / Docker Containers (AWS / DigitalOcean)',
    desc: 'نظام سحابي لإدارة العيادات يشمل حجز المواعيد أونلاين من الصفحة العامة، ملفات المرضى الإلكترونية، تذكير بالمواعيد عبر واتساب و SMS، فواتير إلكترونية، صلاحيات للأطباء وموظفي الاستقبال والمدير، مع الالتزام بمعايير حماية البيانات الصحية.',
  },
  {
    title: 'أكاديمية تعليمية ومنصة كورسات تفاعلية',
    scale: 'مشروع متوسط (SME / Growth)',
    lang: 'TypeScript + React (TS / TSX) - Next.js Fullstack',
    arch: 'Clean Architecture / Hexagonal (المعمارية النظيفة)',
    db: 'PostgreSQL (علائقية متقدمة مع JSONB)',
    hosting: 'Serverless Edge (Vercel / Cloudflare Pages)',
    desc: 'منصة تعليمية لعرض وبيع الدورات التدريبية، صفحات تعريفية ديناميكية للمدربين والدورات، بوابات دفع إلكتروني، شهادات تخرج PDF، نظام اختبارات، لوحة تحكم للمدربين والطلاب والإدارة، وتكامل مع Google Analytics و AdSense للمقالات المجانية.',
  },
  {
    title: 'نظام ERP لإدارة العقارات والأملاك',
    scale: 'مشروع كبير (Enterprise)',
    lang: 'PHP 8.3 (Laravel) + Blade / Inertia TSX',
    arch: 'Modular Monolith (متجانسة معيارية قابلة للتوسع)',
    db: 'MySQL 8 / MariaDB (علائقية قياسية)',
    hosting: 'Cloud VPS / Docker Containers (AWS / DigitalOcean)',
    desc: 'نظام شامل لإدارة المكاتب العقارية والعقارات المعروضة للبيع والإيجار على الموقع العام، إدارة عقود الإيجار والأقساط، تنبيهات الاستحقاق عبر واتساب و SMS، رفع المستندات والصور، وصلاحيات متعددة للمسوقين والمحاسبين والملاك.',
  },
];
