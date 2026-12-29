import { createError, defineEventHandler } from 'nuxt/server'

// Старые клиенты удаляли ответ перед повтором. Не разрешаем потерю истории.
export default defineEventHandler(async (event) => {
  requireChatVisitor(event)
  throw createError({ status: 409, message: 'Обновите страницу и повторите запрос.' })
})
