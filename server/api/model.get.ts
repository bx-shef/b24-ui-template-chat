import { defineEventHandler } from 'nuxt/server'
import { publicProviderSettings } from '../utils/chat-provider'

export default defineEventHandler(() => publicProviderSettings())
