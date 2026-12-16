import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3333),
  MONGODB_URI: z.string().min(1),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SOURCE_URL: z.string().url(),
  SYNC_CRON: z.string().optional().default(''),
  // Sincroniza ao subir a API (pega laudos lançados enquanto ela estava desligada)
  SYNC_ON_START: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  // Proxies na frente da API (Vercel, Render, nginx): o limite de requisições usa o IP real
  TRUST_PROXY: z.coerce
    .number()
    .int()
    .min(0)
    .default(process.env.VERCEL ? 1 : 0),
  ADMIN_API_KEY: z.string().min(8),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
