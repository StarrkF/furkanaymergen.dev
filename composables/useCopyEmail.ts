export function useCopyEmail() {
  const { t, locale } = useI18n()
  const { showToast } = useToast()

  return async () => {
    try {
      await navigator.clipboard.writeText('faymergen98@gmail.com')
    } catch {
      showToast(locale.value === 'tr' ? 'Kopyalanamadı. Lütfen e-posta bağlantısını kullanın.' : 'Could not copy. Please use the email link.')
      return
    }
    showToast(t('hero.button.email_copied'))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    try {
      const { default: confetti } = await import('canvas-confetti')
      confetti({
        particleCount: 60,
        spread: 65,
        origin: { y: 0.8 },
        colors: ['#71717a', '#a1a1aa', '#d4d4d8', '#94a3b8'],
        disableForReducedMotion: true
      })
    } catch {
      // Clipboard success is independent of this optional visual effect.
    }
  }
}