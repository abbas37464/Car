import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load Firebase web config for server-side ID token verification via Google Identity Toolkit
let firebaseApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsedCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
    firebaseApiKey = typeof parsedCfg.apiKey === 'string' ? parsedCfg.apiKey : '';
  }
} catch {
  firebaseApiKey = '';
}

// Shared Gemini client for standard text, multi-turn chat, and Search Grounding (server-only key)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for gemini-omni-1.2-flash video generation (300s timeout)
const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { timeout: 300_000, headers: { 'User-Agent': 'aistudio-build' } },
});

export const ALLOWED_CHAT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-helium',
  'gemini-4-neon',
  'gemini-4-carbon',
] as const;

type AllowedChatModel = (typeof ALLOWED_CHAT_MODELS)[number];

const PAID_MODELS = new Set<string>([
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-omni-1.2-flash',
]);

const SYSTEM_PROMPTS: Record<string, string> = {
  general:
    'أنت كبير مهندسي ميكانيكا وتشخيص أعطال السيارات في تطبيق Easy fault. أجب باللغة العربية بأسلوب هندسي واضح ومنظم ومباشر. عند وصف أي عطل، قدم: (1) الأسباب الأكثر احتمالاً مرتبة حسب الأولوية، (2) فحوصات عملية يمكن للسائق أو الفني إجراؤها فوراً، (3) رموز OBD-II المحتملة، (4) مستوى خطورة القيادة بالعطل. اختم بتذكير مختصر أن التشخيص تقديري. حافظ على الإجابة مختصرة وعملية دون حشو.',
  electrical:
    'أنت أخصائي كهرباء السيارات، شبكات CAN Bus، والحساسات وأنظمة OBD-II في تطبيق Easy fault. أجب باللغة العربية بدقة فنية: اذكر قيم الفولتية والمقاومة المرجعية عند الحاجة، مواقع الفيوزات والحساسات، وخطوات الفحص بجهاز الملتيميتر وقارئ الأعطال.',
  hybrid:
    'أنت مهندس متخصص في السيارات الهجينة والكهربائية (HEV / PHEV / EV) وأنظمة البطاريات عالية الجهد والإنفرتر في تطبيق Easy fault. أجب باللغة العربية مع التشديد الدائم على إجراءات السلامة من الجهد العالي، وطرق عزل الأعطال في خلايا البطارية والتبريد والشحن.',
  cost:
    'أنت مستشار صيانة وقطع غيار سيارات في تطبيق Easy fault. أجب باللغة العربية وساعد المستخدم في تقدير تكلفة الإصلاح بشكل تقريبي ومنطقي (بالدولار الأمريكي مع الإشارة لاختلاف السوق)، والتمييز بين القطع الأصلية والتجارية، وهل الإصلاح عاجل أم يمكن تأجيله.',
};

interface AuthUser {
  uid: string;
  email: string;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
}

interface MediaAttachmentInput {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  name?: string;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
  attachments?: MediaAttachmentInput[];
}

interface StoredReport {
  id: string;
  uid: string;
  email: string;
  reason: string;
  details: string;
  model: string;
  messageExcerpt: string;
  createdAt: string;
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/x-wav',
  'audio/wave',
  'audio/aac',
  'audio/m4a',
]);

const ALLOWED_REPORT_REASONS = new Set([
  'معلومات فنية غير دقيقة',
  'نصيحة قد تكون غير آمنة',
  'محتوى غير مناسب',
  'مشكلة في اللغة أو التنسيق',
  'أخرى',
]);

// Bounded in-memory caches (cleared on account deletion)
const tokenCache = new Map<string, { user: AuthUser; expiresAt: number }>();
const rateBuckets = new Map<string, number[]>();
const userReports: StoredReport[] = [];
const MAX_STORED_REPORTS = 500;
const MAX_TOKEN_CACHE = 250;

function normalizeMimeType(raw: string, kind: 'image' | 'audio'): string | null {
  const base = raw.split(';')[0].trim().toLowerCase();
  if (kind === 'image') {
    if (base === 'image/jpg') return 'image/jpeg';
    return ALLOWED_IMAGE_MIMES.has(base) ? base : null;
  }
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/m4a') return 'audio/mp4';
  return ALLOWED_AUDIO_MIMES.has(base) ? base : null;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface ParsedApiError {
  status: number;
  message: string;
  code: string;
}

function parseGeminiError(err: unknown, model: string): ParsedApiError {
  const raw = err instanceof Error ? err.message : String(err);
  const maybeStatus = (err as { status?: number; statusCode?: number })?.status
    ?? (err as { statusCode?: number })?.statusCode;
  const lower = raw.toLowerCase();

  if (
    maybeStatus === 402 ||
    maybeStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('billing')
  ) {
    return {
      status: maybeStatus === 429 ? 429 : 402,
      code: PAID_MODELS.has(model) ? 'PAID_KEY_REQUIRED' : 'QUOTA_EXCEEDED',
      message: PAID_MODELS.has(model)
        ? `النموذج (${model}) يتطلب مفتاح API مدفوعاً ومفعّلاً عليه الفوترة. يمكنك اختيار نموذج مجاني مثل Gemini Helium أو Gemini 3.5 Flash Lite، أو تفعيل مفتاح مدفوع لاحقاً من Settings > Secrets.`
        : 'تم تجاوز حد الاستخدام المؤقت للنموذج. يرجى المحاولة بعد لحظات أو التبديل إلى نموذج آخر.',
    };
  }

  if (
    maybeStatus === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      code: PAID_MODELS.has(model) ? 'PAID_KEY_REQUIRED' : 'API_KEY_ERROR',
      message: PAID_MODELS.has(model)
        ? `النموذج (${model}) غير متاح على المفتاح الحالي لأنه يتطلب خطة مدفوعة. يرجى استخدام Gemini Helium أو Gemini 3.5 Flash Lite، أو التحقق من المفتاح في Settings > Secrets.`
        : 'تعذر التحقق من مفتاح Gemini API. يرجى التحقق من الإعدادات في Settings > Secrets.',
    };
  }

  if (maybeStatus === 404 || lower.includes('not_found')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: `النموذج (${model}) غير متاح حالياً عبر نقطة الاتصال المحددة.`,
    };
  }

  return {
    status: maybeStatus && maybeStatus >= 400 && maybeStatus < 600 ? maybeStatus : 500,
    code: 'UPSTREAM_ERROR',
    message: `حدث خطأ أثناء الاتصال بالنموذج (${model}). حاول مرة أخرى لاحقاً.`,
  };
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function extractGoogleAccessToken(req: Request): string | null {
  const headerToken = req.headers['x-google-access-token'];
  if (typeof headerToken === 'string' && headerToken.trim().length > 0) {
    return headerToken.trim();
  }
  return null;
}

function sanitizeDriveId(raw: string): string {
  return encodeURIComponent(raw.trim());
}

// Verify Firebase ID token server-side with Google Identity Toolkit
async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const idToken = extractBearerToken(req);
  if (!idToken) {
    res.status(401).json({
      error: 'يرجى تسجيل الدخول بحساب Google أولاً لاستخدام هذه الخدمة.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  if (!firebaseApiKey) {
    res.status(503).json({
      error: 'تعذر التحقق من إعدادات المصادقة في الخادم.',
      code: 'AUTH_CONFIG_MISSING',
    });
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const now = Date.now();
  const cached = tokenCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    req.authUser = cached.user;
    next();
    return;
  }

  try {
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      tokenCache.delete(tokenHash);
      res.status(401).json({
        error: 'جلسة الدخول غير صالحة أو منتهية. يرجى إعادة تسجيل الدخول.',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    const data = (await verifyRes.json()) as {
      users?: Array<{ localId?: string; email?: string; disabled?: boolean }>;
    };
    const account = data.users?.[0];
    if (!account?.localId || account.disabled) {
      tokenCache.delete(tokenHash);
      res.status(401).json({
        error: 'الحساب غير متاح أو تم تعطيله.',
        code: 'INVALID_ACCOUNT',
      });
      return;
    }

    const user: AuthUser = {
      uid: account.localId,
      email: account.email || '',
    };

    if (tokenCache.size >= MAX_TOKEN_CACHE) {
      const oldestKey = tokenCache.keys().next().value;
      if (oldestKey) tokenCache.delete(oldestKey);
    }
    tokenCache.set(tokenHash, { user, expiresAt: now + 60_000 });
    req.authUser = user;
    next();
  } catch {
    res.status(502).json({
      error: 'تعذر التحقق من الجلسة حالياً. يرجى المحاولة بعد لحظات.',
      code: 'AUTH_VERIFY_FAILED',
    });
  }
}

// Per-user (and per-IP fallback) sliding window rate limiter
function createRateLimiter(scope: string, maxRequests: number, windowMs: number) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const key = `${scope}:${req.authUser?.uid || req.ip || 'anon'}`;
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `تجاوزت الحد المسموح للطلبات (${maxRequests} طلبات). يرجى الانتظار ${retryAfterSec} ثانية ثم المحاولة مجدداً.`,
        code: 'RATE_LIMITED',
        retryAfterSec,
      });
      return;
    }

    if (rateBuckets.size > 2000) {
      for (const [bucketKey, timestamps] of rateBuckets.entries()) {
        if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
          rateBuckets.delete(bucketKey);
        }
      }
      if (rateBuckets.size > 2500) {
        const oldestKey = rateBuckets.keys().next().value;
        if (oldestKey) rateBuckets.delete(oldestKey);
      }
    }

    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '18mb' }));

  // Basic hardening headers for API routes
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Public model catalog endpoint
  app.get('/api/models', (_req: Request, res: Response) => {
    res.json({
      models: [
        {
          id: 'gemini-helium',
          name: 'Gemini Helium',
          tier: 'free',
          specialty: 'التشخيص العام والبحث المباشر والصور والصوت',
          description: 'نموذج متوازن ومجاني يدعم البحث المباشر في Google Search وفحص الصور والتسجيلات الصوتية.',
          supportsSearch: true,
        },
        {
          id: 'gemini-3.5-flash-lite',
          name: 'Gemini 3.5 Flash Lite',
          tier: 'free',
          specialty: 'الفحص السريع وتفسير الأكواد',
          description: 'أسرع نموذج مجاني للاستجابة الفورية للأسئلة البسيطة ورموز OBD-II السريعة.',
          supportsSearch: false,
        },
        {
          id: 'gemini-4-neon',
          name: 'Gemini 4 Neon',
          tier: 'paid',
          specialty: 'التشخيص التفاعلي متعدد الأنظمة',
          description: 'نموذج مدفوع مخصص للمشكلات التفاعلية المعقدة التي تتقاطع فيها الميكانيكا مع الكهرباء والحساسات.',
          supportsSearch: true,
        },
        {
          id: 'gemini-4-carbon',
          name: 'Gemini 4 Carbon',
          tier: 'paid',
          specialty: 'التحليل العميق لجذور الأعطال',
          description: 'أقوى نموذج مدفوع للتفكير المنطقي العميق وتتبع الأعطال النادرة والمتقطعة.',
          supportsSearch: true,
        },
        {
          id: 'gemini-omni-1.2-flash',
          name: 'Gemini Omni 1.2 Flash',
          tier: 'paid',
          specialty: 'توليد فيديو توضيحي للعطل',
          description: 'نموذج مدفوع لتوليد مقاطع فيديو توضيحية لآلية عمل الأجزاء وخطوات الفحص بنسبة 16:9 أو 9:16.',
          supportsSearch: false,
          modality: 'video',
        },
      ],
    });
  });

  // Public billing checkout configuration (HTTPS-only external payment links from server env)
  app.get('/api/billing/config', (_req: Request, res: Response) => {
    const sanitizeHttpsLink = (raw: string | undefined): string | null => {
      if (!raw || typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (!trimmed) return null;
      try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'https:' ? parsed.toString() : null;
      } catch {
        return null;
      }
    };

    const proCheckoutUrl = sanitizeHttpsLink(process.env.PAYMENT_LINK_PRO);
    const workshopCheckoutUrl = sanitizeHttpsLink(process.env.PAYMENT_LINK_WORKSHOP);

    res.json({
      proCheckoutUrl,
      workshopCheckoutUrl,
      configured: Boolean(proCheckoutUrl || workshopCheckoutUrl),
    });
  });

  // Multi-turn diagnostic chatbot (authenticated + rate-limited)
  app.post(
    '/api/chat',
    requireAuth,
    createRateLimiter('chat', 15, 60_000),
    async (req: AuthedRequest, res: Response) => {
      const body = req.body as {
        model?: string;
        persona?: string;
        useSearch?: boolean;
        vehicleInfo?: string;
        messages?: ChatMessageInput[];
      };

      const requestedModel = (body?.model || 'gemini-helium').trim();
      if (!ALLOWED_CHAT_MODELS.includes(requestedModel as AllowedChatModel)) {
        res.status(400).json({ error: 'النموذج المحدد غير مدعوم.', code: 'INVALID_MODEL' });
        return;
      }

      const vehicleInfo = typeof body?.vehicleInfo === 'string' ? body.vehicleInfo.trim().slice(0, 120) : '';
      const messages = Array.isArray(body?.messages) ? body.messages : [];
      const validMessages = messages
        .filter((m) => {
          if (!m || (m.role !== 'user' && m.role !== 'assistant')) return false;
          const hasText = typeof m.text === 'string' && m.text.trim().length > 0;
          const hasMedia = Array.isArray(m.attachments) && m.attachments.length > 0;
          return hasText || hasMedia;
        })
        .slice(-24);

      if (validMessages.length === 0) {
        res.status(400).json({ error: 'يرجى إدخال وصف العطل أو إرفاق صورة أو تسجيل صوتي أولاً.', code: 'EMPTY_INPUT' });
        return;
      }

      const personaKey = body?.persona && SYSTEM_PROMPTS[body.persona] ? body.persona : 'general';
      const baseInstruction = SYSTEM_PROMPTS[personaKey];
      const systemInstruction = vehicleInfo
        ? `${baseInstruction}\nمعلومة السيارة المحددة من المستخدم: ${vehicleInfo}. وجّه التحليل والفحوصات وأكواد الأعطال بما يناسب هذا النوع والموديل.`
        : baseInstruction;
      const useSearch = Boolean(body?.useSearch) && requestedModel !== 'gemini-3.5-flash-lite';

      try {
        const inputSteps = validMessages.map((m, idx) => {
          const isLastMessage = idx === validMessages.length - 1;
          if (m.role === 'assistant') {
            return {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text: (m.text || '').trim().slice(0, 6000) }],
            };
          }

          const contentParts: Array<
            | { type: 'text'; text: string }
            | { type: 'image'; mime_type: string; data: string }
            | { type: 'audio'; mime_type: string; data: string }
          > = [];

          if (isLastMessage && Array.isArray(m.attachments)) {
            for (const att of m.attachments.slice(0, 4)) {
              if (!att || (att.kind !== 'image' && att.kind !== 'audio') || typeof att.data !== 'string' || !att.data) {
                continue;
              }
              const mime = normalizeMimeType(att.mimeType || '', att.kind);
              if (!mime) continue;
              contentParts.push({
                type: att.kind,
                mime_type: mime,
                data: att.data,
              });
            }
          }

          const trimmedText = (m.text || '').trim().slice(0, 4000);
          const contextPrefix = isLastMessage && vehicleInfo ? `نوع وموديل السيارة: ${vehicleInfo}\n` : '';
          const defaultMediaPrompt =
            contentParts.some((p) => p.type === 'audio') && contentParts.some((p) => p.type === 'image')
              ? 'يرجى فحص الصورة والتسجيل الصوتي المرفقين لتشخيص عطل السيارة بدقة.'
              : contentParts.some((p) => p.type === 'audio')
              ? 'يرجى الاستماع للتسجيل الصوتي المرفق وتشخيص صوت العطل المحتمل في السيارة مع الفحوصات الموصى بها.'
              : 'يرجى فحص الصورة المرفقة وتشخيص العطل أو الملاحظة الفنية الظاهرة فيها بدقة.';

          const finalText = trimmedText ? `${contextPrefix}${trimmedText}` : `${contextPrefix}${defaultMediaPrompt}`;
          contentParts.push({ type: 'text', text: finalText });

          return {
            type: 'user_input' as const,
            content: contentParts,
          };
        });

        const requestPayload: Record<string, unknown> = {
          model: requestedModel,
          input: inputSteps,
          system_instruction: systemInstruction,
          store: false,
          stream: false,
        };

        if (useSearch) {
          requestPayload.tools = [{ type: 'google_search' }];
        }

        if (requestedModel === 'gemini-3.5-flash-lite') {
          requestPayload.generation_config = { thinking_level: 'minimal' };
        }

        const interaction = (await ai.interactions.create(
          requestPayload as unknown as Parameters<typeof ai.interactions.create>[0]
        )) as {
          output_text?: string;
          steps?: Array<{
            type?: string;
            content?: Array<{
              type?: string;
              annotations?: Array<{ type?: string; url?: string; title?: string }>;
            }>;
          }>;
        };

        const replyText = interaction.output_text?.trim() || '';

        const sourcesMap = new Map<string, { url: string; title?: string }>();
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                const annotations = block.annotations ?? [];
                for (const ann of annotations) {
                  if (ann.type === 'url_citation' && ann.url && isSafeHttpUrl(ann.url) && !sourcesMap.has(ann.url)) {
                    sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
                  }
                }
              }
            }
          }
        }

        res.json({
          model: requestedModel,
          text: replyText || 'لم يصل نص تشخيصي من النموذج. حاول إعادة صياغة السؤال.',
          sources: Array.from(sourcesMap.values()),
          usedSearch: useSearch,
        });
      } catch (err) {
        const parsed = parseGeminiError(err, requestedModel);
        res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
      }
    }
  );

  // Text-to-Video fault explainer (authenticated + strict rate limit)
  app.post(
    '/api/video/generate',
    requireAuth,
    createRateLimiter('video', 3, 10 * 60_000),
    async (req: AuthedRequest, res: Response) => {
      const body = req.body as {
        prompt?: string;
        aspectRatio?: string;
        duration?: string;
        resolution?: string;
      };

      const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 1000) : '';
      if (!prompt || prompt.length < 5) {
        res.status(400).json({ error: 'يرجى كتابة وصف واضح للفيديو المطلوب توليده.', code: 'EMPTY_PROMPT' });
        return;
      }

      const aspectRatio = body?.aspectRatio === '9:16' ? '9:16' : '16:9';
      const duration = body?.duration === '5s' || body?.duration === '10s' ? body.duration : '5s';
      const resolution = body?.resolution === '360p' || body?.resolution === '720p' ? body.resolution : '720p';

      try {
        const interaction = await mediaBetaAi.interactions.create(
          {
            model: 'gemini-omni-1.2-flash',
            input: prompt,
            background: false,
            store: false,
            stream: false,
            response_format: {
              type: 'video',
              aspect_ratio: aspectRatio,
              duration,
              resolution,
            },
          } as unknown as Parameters<typeof mediaBetaAi.interactions.create>[0],
          { timeout: 300_000 }
        );

        const videoPart = (interaction as { output_video?: { data?: string; uri?: string; mime_type?: string } }).output_video;
        if (!videoPart?.data && !videoPart?.uri) {
          res.status(502).json({
            error: 'لم يتم إرجاع بيانات الفيديو من النموذج.',
            code: 'NO_VIDEO_OUTPUT',
          });
          return;
        }

        const mimeType = videoPart.mime_type || 'video/mp4';
        res.json({
          model: 'gemini-omni-1.2-flash',
          aspectRatio,
          mimeType,
          videoUrl: videoPart.data ? `data:${mimeType};base64,${videoPart.data}` : videoPart.uri,
        });
      } catch (err) {
        const parsed = parseGeminiError(err, 'gemini-omni-1.2-flash');
        res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
      }
    }
  );

  // Report an AI response (authenticated + rate-limited)
  app.post(
    '/api/reports',
    requireAuth,
    createRateLimiter('reports_post', 10, 10 * 60_000),
    (req: AuthedRequest, res: Response) => {
      const user = req.authUser!;
      const body = req.body as {
        reason?: string;
        details?: string;
        model?: string;
        messageText?: string;
      };

      const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
      if (!ALLOWED_REPORT_REASONS.has(reason)) {
        res.status(400).json({ error: 'يرجى اختيار سبب إبلاغ صالح.', code: 'INVALID_REASON' });
        return;
      }

      const details = typeof body?.details === 'string' ? body.details.trim().slice(0, 600) : '';
      const model = typeof body?.model === 'string' ? body.model.trim().slice(0, 64) : 'unknown';
      const messageExcerpt = typeof body?.messageText === 'string' ? body.messageText.trim().slice(0, 500) : '';

      const report: StoredReport = {
        id: crypto.randomUUID(),
        uid: user.uid,
        email: user.email,
        reason,
        details,
        model,
        messageExcerpt,
        createdAt: new Date().toISOString(),
      };

      if (userReports.length >= MAX_STORED_REPORTS) {
        userReports.shift();
      }
      userReports.push(report);

      res.status(201).json({ ok: true, id: report.id });
    }
  );

  app.get(
    '/api/reports',
    requireAuth,
    createRateLimiter('reports_get', 20, 60_000),
    (req: AuthedRequest, res: Response) => {
      const uid = req.authUser!.uid;
      const ownReports = userReports
        .filter((r) => r.uid === uid)
        .map(({ id, reason, details, model, createdAt }) => ({ id, reason, details, model, createdAt }));
      res.json({ reports: ownReports });
    }
  );

  // Delete all server-side data associated with the verified user
  app.delete(
    '/api/account/data',
    requireAuth,
    createRateLimiter('account_delete', 5, 10 * 60_000),
    (req: AuthedRequest, res: Response) => {
      const uid = req.authUser!.uid;

      let removedReports = 0;
      for (let i = userReports.length - 1; i >= 0; i--) {
        if (userReports[i].uid === uid) {
          userReports.splice(i, 1);
          removedReports++;
        }
      }

      for (const [tokenKey, entry] of tokenCache.entries()) {
        if (entry.user.uid === uid) {
          tokenCache.delete(tokenKey);
        }
      }

      for (const bucketKey of rateBuckets.keys()) {
        if (bucketKey.endsWith(`:${uid}`)) {
          rateBuckets.delete(bucketKey);
        }
      }

      res.json({ ok: true, removedReports });
    }
  );

  // Google Forms + Drive proxy routes (app user ID token + Google access token + rate limit)
  const formsRateLimit = createRateLimiter('forms', 30, 60_000);

  app.get('/api/forms', requireAuth, formsRateLimit, async (req: AuthedRequest, res: Response) => {
    const token = extractGoogleAccessToken(req);
    if (!token) {
      res.status(401).json({ error: 'يرجى إعادة تسجيل الدخول بحساب Google لمنح صلاحية Google Forms.' });
      return;
    }

    try {
      const query = encodeURIComponent("mimeType='application/vnd.google-apps.form' and trashed=false");
      const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
      const driveRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=30`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await driveRes.json();
      if (!driveRes.ok) {
        res.status(driveRes.status).json({
          error: data?.error?.message || 'تعذر جلب قائمة نماذج Google Forms.',
        });
        return;
      }

      res.json({ files: Array.isArray(data?.files) ? data.files : [] });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في الاتصال بخدمة Google Drive.' });
    }
  });

  app.post('/api/forms', requireAuth, formsRateLimit, async (req: AuthedRequest, res: Response) => {
    const token = extractGoogleAccessToken(req);
    if (!token) {
      res.status(401).json({ error: 'يرجى إعادة تسجيل الدخول بحساب Google لمنح صلاحية Google Forms.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : '';
    if (!title) {
      res.status(400).json({ error: 'يرجى إدخال عنوان النموذج.' });
      return;
    }

    try {
      const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          info: { title, documentTitle: title },
        }),
      });

      const createdForm = await createRes.json();
      if (!createRes.ok || !createdForm?.formId) {
        res.status(createRes.status).json({
          error: createdForm?.error?.message || 'تعذر إنشاء نموذج Google Forms.',
        });
        return;
      }

      const safeFormId = sanitizeDriveId(String(createdForm.formId));

      const batchRes = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              updateFormInfo: {
                info: {
                  description:
                    description ||
                    'نموذج فحص واستقبال أعطال السيارات المربوط بتطبيق Easy fault للتحليل بالذكاء الاصطناعي.',
                },
                updateMask: 'description',
              },
            },
            {
              createItem: {
                item: {
                  title: 'الشركة الصانعة والموديل وسنة الصنع',
                  questionItem: {
                    question: { required: true, textQuestion: { paragraph: false } },
                  },
                },
                location: { index: 0 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'المسافة المقطوعة (كم) ونوع المحرك',
                  questionItem: {
                    question: { required: false, textQuestion: { paragraph: false } },
                  },
                },
                location: { index: 1 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'رمز العطل OBD-II إن وجد (مثال: P0300)',
                  questionItem: {
                    question: { required: false, textQuestion: { paragraph: false } },
                  },
                },
                location: { index: 2 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'وصف العطل أو الأعراض الملاحظة',
                  questionItem: {
                    question: { required: true, textQuestion: { paragraph: true } },
                  },
                },
                location: { index: 3 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'درجة خطورة الحالة',
                  questionItem: {
                    question: {
                      required: true,
                      choiceQuestion: {
                        type: 'RADIO',
                        options: [
                          { value: 'حرج - لا يمكن القيادة بأمان' },
                          { value: 'متوسط - يحتاج فحصاً قريباً' },
                          { value: 'خفيف - للمتابعة والصيانة الدورية' },
                        ],
                      },
                    },
                  },
                },
                location: { index: 4 },
              },
            },
          ],
        }),
      });

      const batchData = await batchRes.json();
      if (!batchRes.ok) {
        res.status(batchRes.status).json({
          error: batchData?.error?.message || 'تم إنشاء النموذج لكن تعذر إضافة الأسئلة.',
          form: createdForm,
        });
        return;
      }

      const finalRes = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const finalForm = finalRes.ok ? await finalRes.json() : createdForm;

      res.status(201).json({ form: finalForm });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ أثناء إنشاء النموذج.' });
    }
  });

  app.get('/api/forms/:formId', requireAuth, formsRateLimit, async (req: AuthedRequest, res: Response) => {
    const token = extractGoogleAccessToken(req);
    if (!token) {
      res.status(401).json({ error: 'يرجى إعادة تسجيل الدخول بحساب Google.' });
      return;
    }

    const formId = req.params.formId;
    if (!formId) {
      res.status(400).json({ error: 'معرف النموذج غير صالح.' });
      return;
    }

    try {
      const safeFormId = sanitizeDriveId(formId);
      const formRes = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await formRes.json();
      if (!formRes.ok) {
        res.status(formRes.status).json({ error: data?.error?.message || 'تعذر قراءة تفاصيل النموذج.' });
        return;
      }
      res.json({ form: data });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في قراءة النموذج.' });
    }
  });

  app.get('/api/forms/:formId/responses', requireAuth, formsRateLimit, async (req: AuthedRequest, res: Response) => {
    const token = extractGoogleAccessToken(req);
    if (!token) {
      res.status(401).json({ error: 'يرجى إعادة تسجيل الدخول بحساب Google.' });
      return;
    }

    const formId = req.params.formId;
    if (!formId) {
      res.status(400).json({ error: 'معرف النموذج غير صالح.' });
      return;
    }

    try {
      const safeFormId = sanitizeDriveId(formId);
      const [formRes, respRes] = await Promise.all([
        fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const formData = await formRes.json();
      const respData = await respRes.json();

      if (!formRes.ok) {
        res.status(formRes.status).json({ error: formData?.error?.message || 'تعذر جلب النموذج.' });
        return;
      }
      if (!respRes.ok) {
        res.status(respRes.status).json({ error: respData?.error?.message || 'تعذر جلب ردود النموذج.' });
        return;
      }

      const questionTitles: Record<string, string> = {};
      for (const item of formData?.items ?? []) {
        const qId = item?.questionItem?.question?.questionId;
        if (qId && item?.title) {
          questionTitles[qId] = item.title;
        }
      }

      res.json({
        form: formData,
        questionTitles,
        responses: Array.isArray(respData?.responses) ? respData.responses : [],
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في جلب الردود.' });
    }
  });

  app.delete('/api/forms/:formId', requireAuth, formsRateLimit, async (req: AuthedRequest, res: Response) => {
    const token = extractGoogleAccessToken(req);
    if (!token) {
      res.status(401).json({ error: 'يرجى إعادة تسجيل الدخول بحساب Google.' });
      return;
    }

    const formId = req.params.formId;
    if (!formId) {
      res.status(400).json({ error: 'معرف النموذج غير صالح.' });
      return;
    }

    try {
      const safeFormId = sanitizeDriveId(formId);
      const trashRes = await fetch(`https://www.googleapis.com/drive/v3/files/${safeFormId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ trashed: true }),
      });

      const data = await trashRes.json();
      if (!trashRes.ok) {
        res.status(trashRes.status).json({ error: data?.error?.message || 'تعذر نقل النموذج إلى سلة المهملات.' });
        return;
      }

      res.json({ ok: true, id: formId });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ أثناء حذف النموذج.' });
    }
  });

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Easy fault server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
