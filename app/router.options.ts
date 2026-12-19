import type { RouterConfig } from '@nuxt/schema'

const stripLocalePrefix = (path: string) => {
  const normalized = path.replace(/^\/(tr|en)(?=\/|$)/, '') || '/'
  return normalized.length > 1 && normalized.endsWith('/') ? normalized.slice(0, -1) : normalized
}

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }

    if (from.path !== to.path && stripLocalePrefix(from.path) === stripLocalePrefix(to.path)) {
      return false
    }

    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }

    return { top: 0 }
  }
}
