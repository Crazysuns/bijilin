export interface ChipRank {
  name: string
  node: string
  single: number
  multi: number
  device: string
}

/** 手机 SoC 参考榜（Geekbench 6 量级，示意数据，可后续替换为官方榜单） */
export const PHONE_SOCS: ChipRank[] = [
  { name: 'Apple A19 Pro', node: '3nm', single: 3900, multi: 9700, device: 'iPhone 17 Pro' },
  { name: '骁龙 8 Elite Gen 5', node: '3nm', single: 3750, multi: 11200, device: '小米 17 Pro' },
  { name: '天玑 9500', node: '3nm', single: 3500, multi: 10500, device: 'vivo X300 Pro' },
  { name: 'Apple A18 Pro', node: '3nm', single: 3300, multi: 8100, device: 'iPhone 16 Pro' },
  { name: '骁龙 8 Elite', node: '3nm', single: 3000, multi: 9400, device: '小米 15 Pro' },
  { name: '天玑 9400', node: '3nm', single: 2900, multi: 9000, device: 'vivo X200 Pro' },
  { name: 'Apple A17 Pro', node: '3nm', single: 2900, multi: 7200, device: 'iPhone 15 Pro' },
  { name: '骁龙 8 Gen 3', node: '4nm', single: 2200, multi: 7000, device: '小米 14 Pro' },
  { name: 'Exynos 2400', node: '4nm', single: 2100, multi: 6700, device: 'Galaxy S24' },
  { name: 'Tensor G4', node: '4nm', single: 1900, multi: 4700, device: 'Pixel 9 Pro' },
  { name: '麒麟 9020', node: '7nm', single: 1300, multi: 4300, device: 'Mate 70 Pro' }
]

/** 电脑 CPU 参考榜（Geekbench 6 量级，示意数据） */
export const LAPTOP_CPUS: ChipRank[] = [
  { name: 'Apple M4 Pro', node: '3nm', single: 3900, multi: 22000, device: 'MacBook Pro 14' },
  { name: 'Ryzen 9 9950X', node: '4nm', single: 3400, multi: 22000, device: '台式机' },
  { name: 'Ryzen 7 9800X3D', node: '4nm', single: 3300, multi: 18000, device: '台式机' },
  { name: 'Core Ultra 9 285K', node: '3nm', single: 3200, multi: 22500, device: '台式机' },
  { name: 'Apple M4', node: '3nm', single: 3700, multi: 14500, device: 'MacBook Air 13' },
  { name: 'i9-14900K', node: '10nm', single: 3100, multi: 20500, device: '台式机' },
  { name: 'Core Ultra 7 265K', node: '3nm', single: 3000, multi: 19000, device: '台式机' },
  { name: 'i7-14700K', node: '10nm', single: 2900, multi: 17500, device: '台式机' },
  { name: 'Ryzen 7 9700X', node: '4nm', single: 3100, multi: 16000, device: '台式机' },
  { name: 'Ryzen 5 9600X', node: '4nm', single: 2900, multi: 14000, device: '台式机' }
]

export function scoreOf(c: ChipRank) {
  return Math.round(c.single * 0.4 + c.multi * 0.06)
}
