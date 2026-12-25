import { ref, shallowRef } from 'vue'

export function useSwiperNav() {
  const swiper = shallowRef<any>(null)
  const activeIndex = ref(0)
  return {
    activeIndex,
    breakpoints: {
      320: { slidesPerView: 1, spaceBetween: 16 },
      768: { slidesPerView: 2, spaceBetween: 24 },
      1180: { slidesPerView: 3, spaceBetween: 28 }
    },
    onSwiper: (instance: any) => { swiper.value = instance },
    onSlideChange: (instance: any) => { activeIndex.value = instance.realIndex || 0 },
    slideTo: (index: number) => {
      activeIndex.value = index
      swiper.value?.slideTo(index)
    },
    prev: () => swiper.value?.slidePrev(),
    next: () => swiper.value?.slideNext()
  }
}
