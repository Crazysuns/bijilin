import { ref } from 'vue'

export const toastText = ref('')
let timer: ReturnType<typeof setTimeout> | null = null

export function toast(msg: string, ms = 2000) {
  toastText.value = msg
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    toastText.value = ''
  }, ms)
}
