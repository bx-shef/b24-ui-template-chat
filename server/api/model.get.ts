export default defineEventHandler(() => {
  const config = useRuntimeConfig()
  return { model: config.gatewayKey && config.operatorToken ? config.gatewayModel : null }
})
