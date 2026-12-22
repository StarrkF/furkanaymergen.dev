function scrollToTarget(event) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const href = event.currentTarget.getAttribute('href')
  if (!href?.startsWith('#')) return
  const target = document.getElementById(href.slice(1))
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({ block: 'start' })
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('smooth-scroll', {
    mounted(el) {
      el.addEventListener('click', scrollToTarget)
    },
    beforeUnmount(el) {
      el.removeEventListener('click', scrollToTarget)
    }
  })
})
