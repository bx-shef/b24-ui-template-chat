import { installTemplateRuntime } from '../utils/templateRuntime'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  onNuxtReady(() => installTemplateRuntime(router))
})
