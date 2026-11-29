import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

export default createConfigForNuxt({ features: { standalone: true } }, {
  ignores: ['.nuxt/**', '.output/**', '.data/**', 'dist/**', 'auto-imports.d.ts', 'components.d.ts']
})
