<script setup lang="ts">
import { computed } from 'vue'

const { locale, tm, rt } = useI18n()
const colorMode = useColorMode()
const { scrollProgress } = useScrollTelemetry()

const resolveMsg = (val: any): string => {
  if (typeof val === 'string') return val
  if (!val) return ''
  try {
    return rt(val)
  } catch {
    return String(val)
  }
}

const pageTitle = computed(() => {
  return locale.value === 'tr'
    ? 'Furkan Aymergen | Fullstack Web Developer & Yazılım Mühendisi'
    : 'Furkan Aymergen | Fullstack Web Developer & Software Engineer'
})

const pageDescription = computed(() => {
  return locale.value === 'tr'
    ? 'Furkan Aymergen - Bilgisayar Mühendisi ve Fullstack Web Developer. Laravel, Spring Boot, Vue 3, Nuxt 3, Docker ve modern bulut mimarileri uzmanı.'
    : 'Furkan Aymergen - Computer Engineer and Fullstack Web Developer specialized in Laravel, Spring Boot, Vue 3, Nuxt 3, Docker, and modern scalable web architectures.'
})

const site = 'https://furkanaymergen.dev'
const personAvatar = `${site}/images/mfa-about.png`
const ogImage = `${site}/images/og-cover.png`
const i18nHead = useLocaleHead({ addSeoAttributes: true, identifierAttribute: 'id' })
const pageUrl = computed(() => `${site}${locale.value === 'en' ? '/en' : '/'}`)

const projectSchemaItems = computed(() => {
  const raw = tm('project.items')
  if (!Array.isArray(raw)) return []
  return raw.map((item: any, idx: number) => {
    const name = resolveMsg(item?.title)
    const description = resolveMsg(item?.summary)
    const imgPath = resolveMsg(item?.image)
    const link = resolveMsg(item?.link)
    const categoryLabel = resolveMsg(item?.category_label) || 'SoftwareApplication'
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'SoftwareApplication',
        name,
        description,
        applicationCategory: categoryLabel,
        operatingSystem: categoryLabel.toLowerCase().includes('web') ? 'Web' : 'Windows, macOS',
        ...(imgPath ? { image: `${site}${imgPath}` } : {}),
        ...(link && !link.includes('#') ? { url: link } : {}),
        author: { '@id': `${site}/#person` }
      }
    }
  })
})

useHead(() => ({
  title: pageTitle.value,
  meta: [
    ...(i18nHead.value.meta || []).map(meta => meta.property === 'og:url' ? { ...meta, content: pageUrl.value } : meta),
    { name: 'description', content: pageDescription.value },
    { name: 'author', content: 'Furkan Aymergen' },
    { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
    { name: 'theme-color', content: colorMode.value === 'light' ? '#f7f7f8' : '#141518' },

    // OpenGraph
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: pageDescription.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:image', content: ogImage },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: pageTitle.value },
    { property: 'og:site_name', content: 'Furkan Aymergen Portfolio' },

    // Twitter Card
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: pageTitle.value },
    { name: 'twitter:description', content: pageDescription.value },
    { name: 'twitter:image', content: ogImage },
    { name: 'twitter:image:alt', content: pageTitle.value },
    { name: 'twitter:creator', content: '@StarrkF' }
  ],
  link: [
    ...(i18nHead.value.link || []).map(link => ({
      ...link,
      href: link.href === site ? `${site}/` : link.href
    })),
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    { rel: 'preload', href: '/fonts/space-grotesk-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
    { rel: 'preload', href: '/fonts/plus-jakarta-sans-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }
  ],
  htmlAttrs: {
    lang: locale.value || 'tr'
  },
  script: [
    {
      key: 'person-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": `${site}/#person`,
        "name": "Furkan Aymergen",
        "email": "faymergen98@gmail.com",
        "url": `${site}/`,
        "description": pageDescription.value,
        "image": personAvatar,
        "sameAs": [
          "https://github.com/StarrkF",
          "https://www.linkedin.com/in/muhammed-furkan-aymergen-25646b174/",
          "https://stackoverflow.com/users/16917642/starrk"
        ],
        "jobTitle": "Fullstack Web Developer & Software Engineer",
        "worksFor": {
          "@type": "Organization",
          "name": "BTK"
        },
        "alumniOf": {
          "@type": "CollegeOrUniversity",
          "name": "Selçuk Üniversitesi"
        },
        "knowsAbout": [
          "Laravel",
          "Vue.js",
          "Nuxt.js",
          "Spring Boot",
          "Java",
          "TypeScript",
          "Docker",
          "PostgreSQL",
          "REST APIs",
          "Clean Architecture",
          "Microservices"
        ]
      })
    },
    {
      key: 'website-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${site}/#website`,
        "name": "Furkan Aymergen",
        "url": `${site}/`,
        "inLanguage": ["tr", "en"],
        "description": "Furkan Aymergen Portfolio & Engineering Showcase",
        "author": {
          "@id": `${site}/#person`
        }
      })
    },
    {
      key: 'profile-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        '@id': `${pageUrl.value}#profile`,
        url: pageUrl.value,
        name: pageTitle.value,
        description: pageDescription.value,
        inLanguage: locale.value,
        isPartOf: { '@id': `${site}/#website` },
        mainEntity: { '@id': `${site}/#person` }
      })
    },
    {
      key: 'projects-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        '@id': `${pageUrl.value}#projects-list`,
        name: locale.value === 'tr' ? 'Öne Çıkan Projeler' : 'Featured Projects',
        inLanguage: locale.value,
        itemListElement: projectSchemaItems.value
      })
    }
  ]
}))
</script>

<template>
  <div class="relative min-h-screen bg-base-100 text-base-content selection:bg-primary selection:text-primary-content font-sans transition-colors duration-200">
    <a class="skip-link" href="#main-content">{{ locale === 'tr' ? 'Ana içeriğe geç' : 'Skip to main content' }}</a>
    <!-- Top Scroll Progress Bar (GPU Accelerated) -->
    <div
      class="fixed top-0 left-0 right-0 h-0.5 bg-primary/70 z-999999 transition-transform duration-75 origin-left will-change-transform"
      :style="{ transform: `scaleX(${scrollProgress / 100})` }"
    ></div>

    <!-- Ambient Interactive Particle Background -->
    <AmbientBackground />

    <!-- Fluid Custom Trailing Cursor -->
    <CustomCursor />

    <!-- Right-Side Floating Animated HUD Scroll Navigator -->
    <ScrollIndicator />

    <!-- Global Toast Alert Provider -->
    <ToastNotification />

    <!-- Main Content Layout -->
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
