import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "production", "test"]),
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(1),
    DOMAIN_NAME: z.string().min(1),
    EMAIL_PROVIDER: z.enum(["resend", "sequenzy"]).optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
    SEQUENZY_API_KEY: z.string().min(1).optional(),
    SEQUENZY_FROM: z.string().min(1).optional(),
    SEQUENZY_API_URL: z.string().url().optional(),
  },
  client: {
    NEXT_PUBLIC_BASE_URL: z.string().min(1),
    NEXT_PUBLIC_BETTER_AUTH_URL: z.string().min(1),
  },
  runtimeEnv: {
    // Server Side
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    DOMAIN_NAME: process.env.DOMAIN_NAME,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SEQUENZY_API_KEY: process.env.SEQUENZY_API_KEY,
    SEQUENZY_FROM: process.env.SEQUENZY_FROM,
    SEQUENZY_API_URL: process.env.SEQUENZY_API_URL,

    // Client Accessible
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
    NEXT_PUBLIC_BETTER_AUTH_URL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
  },
});
