import { z } from 'zod'

// Users only send text and uploaded files, reasoning and tool parts come from the model
export const userMessageSchema = z.object({
  id: z.string().min(1).max(128).optional(),
  role: z.literal('user'),
  parts: z.array(z.discriminatedUnion('type', [
    z.object({ type: z.literal('text'), text: z.string().max(65536) }),
    z.object({ type: z.literal('file'), mediaType: z.string(), url: z.string().regex(/^\/api\/files\/[0-9a-f-]{36}$/), filename: z.string().max(256).optional() })
  ])).min(1).max(16)
})
