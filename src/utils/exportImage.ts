import { toJpeg, toPng } from 'html-to-image'

export interface ShootOptions {
  width: number
  height: number
  type?: 'png' | 'jpeg'
  scale?: number
  background?: string
}

/**
 * 把 DOM 节点渲染成图片 dataURL。
 * 网页版用 html-to-image；打包成桌面端后可替换为 Electron 原生截图。
 */
export async function shoot(node: HTMLElement, opts: ShootOptions): Promise<string> {
  const { width, height, type = 'png', scale = 2, background = '#ffffff' } = opts
  const fn = type === 'jpeg' ? toJpeg : toPng
  return fn(node, {
    width,
    height,
    pixelRatio: scale,
    quality: 0.94,
    backgroundColor: background,
    cacheBust: true,
    style: { transform: 'none', transformOrigin: 'top left' }
  })
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

export function safeName(text: string): string {
  return text.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 60)
}
