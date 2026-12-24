import type { BestDir, Category, FieldDef, GroupDef, ParamValue, Product } from '@/types'

const f = (key: string, label: string, type: 'number' | 'text', unit?: string, dir?: BestDir): FieldDef => ({
  key,
  label,
  type,
  unit,
  dir: dir ?? null
})

const g = (key: string, label: string, fields: FieldDef[]): GroupDef => ({ key, label, fields })

const now = Date.now()

const cat = (id: string, name: string, groups: GroupDef[]): Category => ({
  id,
  name,
  builtin: true,
  groups,
  createdAt: now
})

/* ============ 品类模板 ============ */

export const seedCategories = (): Category[] => [
  cat('phone', '手机', [
    g('screen', '屏幕', [
      f('screen.size', '尺寸', 'number', '英寸', 'up'),
      f('screen.resolution', '分辨率', 'text'),
      f('screen.ppi', '像素密度', 'number', 'PPI', 'up'),
      f('screen.refresh', '刷新率', 'number', 'Hz', 'up'),
      f('screen.brightness', '峰值亮度', 'number', 'nit', 'up'),
      f('screen.panel', '面板类型', 'text')
    ]),
    g('perf', '性能', [
      f('perf.soc', '芯片', 'text'),
      f('perf.process', '制程', 'number', 'nm', 'down'),
      f('perf.ram', '运行内存', 'number', 'GB', 'up'),
      f('perf.storage', '存储容量', 'number', 'GB', 'up'),
      f('perf.gpu', 'GPU', 'text')
    ]),
    g('camera', '影像', [
      f('camera.main', '主摄像素', 'number', 'MP', 'up'),
      f('camera.aperture', '主摄光圈', 'text'),
      f('camera.sensor', '主摄传感器', 'text'),
      f('camera.ultrawide', '超广角', 'number', 'MP', 'up'),
      f('camera.telephoto', '长焦', 'number', 'MP', 'up'),
      f('camera.zoom', '光学变焦', 'number', '倍', 'up'),
      f('camera.front', '前置镜头', 'number', 'MP', 'up')
    ]),
    g('battery', '续航', [
      f('battery.capacity', '电池容量', 'number', 'mAh', 'up'),
      f('battery.wired', '有线快充', 'number', 'W', 'up'),
      f('battery.wireless', '无线充电', 'number', 'W', 'up')
    ]),
    g('body', '机身', [
      f('body.thickness', '厚度', 'number', 'mm', 'down'),
      f('body.weight', '重量', 'number', 'g', 'down'),
      f('body.material', '机身材质', 'text')
    ]),
    g('other', '其他', [
      f('other.ip', '防护等级', 'text'),
      f('other.os', '操作系统', 'text'),
      f('other.wifi', 'WiFi', 'text'),
      f('other.bluetooth', '蓝牙', 'text'),
      f('other.nfc', 'NFC', 'text'),
      f('other.usb', '充电接口', 'text')
    ])
  ]),

  cat('fold', '折叠屏手机', [
    g('fold', '折叠结构', [
      f('fold.type', '折叠方式', 'text'),
      f('fold.hinge', '铰链', 'text'),
      f('fold.innerSize', '内屏尺寸', 'number', '英寸', 'up'),
      f('fold.innerRefresh', '内屏刷新率', 'number', 'Hz', 'up'),
      f('fold.outerSize', '外屏尺寸', 'number', '英寸', 'up'),
      f('fold.foldedThickness', '折叠厚度', 'number', 'mm', 'down'),
      f('fold.openThickness', '展开厚度', 'number', 'mm', 'down')
    ]),
    g('perf', '性能', [
      f('perf.soc', '芯片', 'text'),
      f('perf.process', '制程', 'number', 'nm', 'down'),
      f('perf.ram', '运行内存', 'number', 'GB', 'up'),
      f('perf.storage', '存储容量', 'number', 'GB', 'up')
    ]),
    g('camera', '影像', [
      f('camera.main', '主摄像素', 'number', 'MP', 'up'),
      f('camera.ultrawide', '超广角', 'number', 'MP', 'up'),
      f('camera.telephoto', '长焦', 'number', 'MP', 'up'),
      f('camera.front', '前置镜头', 'number', 'MP', 'up')
    ]),
    g('battery', '续航', [
      f('battery.capacity', '电池容量', 'number', 'mAh', 'up'),
      f('battery.wired', '有线快充', 'number', 'W', 'up'),
      f('battery.wireless', '无线充电', 'number', 'W', 'up')
    ]),
    g('body', '机身', [
      f('body.weight', '重量', 'number', 'g', 'down'),
      f('other.ip', '防护等级', 'text')
    ])
  ]),

  cat('laptop', '电脑', [
    g('cpu', '处理器', [
      f('cpu.model', 'CPU 型号', 'text'),
      f('cpu.cores', '核心数', 'number', '核', 'up'),
      f('cpu.threads', '线程数', 'number', '线程', 'up'),
      f('cpu.base', '基础频率', 'number', 'GHz', 'up'),
      f('cpu.boost', '最大睿频', 'number', 'GHz', 'up'),
      f('cpu.process', '制程', 'number', 'nm', 'down'),
      f('cpu.tdp', 'TDP', 'number', 'W', 'down')
    ]),
    g('gpu', '显卡', [
      f('gpu.model', 'GPU 型号', 'text'),
      f('gpu.vram', '显存容量', 'number', 'GB', 'up')
    ]),
    g('mem', '内存', [
      f('mem.ram', '容量', 'number', 'GB', 'up'),
      f('mem.type', '类型', 'text'),
      f('mem.freq', '频率', 'number', 'MHz', 'up'),
      f('mem.slots', '插槽数', 'number', '个', 'up')
    ]),
    g('store', '存储', [
      f('store.capacity', '容量', 'number', 'GB', 'up'),
      f('store.type', '类型', 'text')
    ]),
    g('screen', '屏幕', [
      f('screen.size', '尺寸', 'number', '英寸', 'up'),
      f('screen.resolution', '分辨率', 'text'),
      f('screen.refresh', '刷新率', 'number', 'Hz', 'up'),
      f('screen.brightness', '亮度', 'number', 'nit', 'up'),
      f('screen.gamut', '色域', 'text'),
      f('screen.touch', '触控', 'text')
    ]),
    g('battery', '续航', [
      f('battery.capacity', '电池容量', 'number', 'Wh', 'up'),
      f('battery.endurance', '视频续航', 'number', '小时', 'up'),
      f('battery.charge', '充电功率', 'number', 'W', 'up')
    ]),
    g('body', '机身', [
      f('body.weight', '重量', 'number', 'kg', 'down'),
      f('body.thickness', '厚度', 'number', 'mm', 'down'),
      f('body.material', '材质', 'text')
    ]),
    g('ports', '接口', [
      f('ports.usbA', 'USB-A', 'number', '个', 'up'),
      f('ports.usbC', 'USB-C', 'number', '个', 'up'),
      f('ports.hdmi', 'HDMI', 'text'),
      f('ports.thunderbolt', '雷电接口', 'text'),
      f('ports.card', '读卡器', 'text'),
      f('ports.lan', '网口', 'text')
    ]),
    g('other', '其他', [
      f('other.wifi', 'WiFi', 'text'),
      f('other.bluetooth', '蓝牙', 'text'),
      f('other.os', '操作系统', 'text')
    ])
  ]),

  cat('tablet', '平板电脑', [
    g('screen', '屏幕', [
      f('screen.size', '尺寸', 'number', '英寸', 'up'),
      f('screen.resolution', '分辨率', 'text'),
      f('screen.ppi', '像素密度', 'number', 'PPI', 'up'),
      f('screen.refresh', '刷新率', 'number', 'Hz', 'up'),
      f('screen.brightness', '亮度', 'number', 'nit', 'up'),
      f('screen.panel', '面板类型', 'text')
    ]),
    g('perf', '性能', [
      f('perf.soc', '芯片', 'text'),
      f('perf.process', '制程', 'number', 'nm', 'down'),
      f('perf.ram', '运行内存', 'number', 'GB', 'up'),
      f('perf.storage', '存储容量', 'number', 'GB', 'up')
    ]),
    g('camera', '影像', [
      f('camera.main', '后置镜头', 'number', 'MP', 'up'),
      f('camera.front', '前置镜头', 'number', 'MP', 'up')
    ]),
    g('battery', '续航', [
      f('battery.capacity', '电池容量', 'number', 'mAh', 'up'),
      f('battery.charge', '充电功率', 'number', 'W', 'up'),
      f('battery.endurance', '续航时间', 'number', '小时', 'up')
    ]),
    g('body', '机身', [
      f('body.thickness', '厚度', 'number', 'mm', 'down'),
      f('body.weight', '重量', 'number', 'g', 'down')
    ]),
    g('other', '其他', [
      f('other.stylus', '手写笔', 'text'),
      f('other.keyboard', '磁吸键盘', 'text'),
      f('other.cellular', '蜂窝网络', 'text'),
      f('other.wifi', 'WiFi', 'text'),
      f('other.usb', '接口', 'text')
    ])
  ]),

  cat('watch', '智能手表', [
    g('screen', '表盘', [
      f('screen.size', '尺寸', 'number', '英寸', 'up'),
      f('screen.resolution', '分辨率', 'text'),
      f('screen.ppi', '像素密度', 'number', 'PPI', 'up'),
      f('screen.brightness', '亮度', 'number', 'nit', 'up')
    ]),
    g('hw', '硬件', [
      f('hw.chip', '芯片', 'text'),
      f('hw.ram', '运行内存', 'number', 'GB', 'up'),
      f('hw.storage', '机身存储', 'number', 'GB', 'up'),
      f('hw.sensors', '健康传感器', 'text'),
      f('hw.gps', 'GPS', 'text')
    ]),
    g('battery', '续航', [
      f('battery.capacity', '电池容量', 'number', 'mAh', 'up'),
      f('battery.endurance', '典型续航', 'number', '天', 'up'),
      f('battery.charge', '充电方式', 'text')
    ]),
    g('conn', '连接', [
      f('conn.bluetooth', '蓝牙', 'text'),
      f('conn.wifi', 'WiFi', 'text'),
      f('conn.cellular', '独立通话', 'text'),
      f('conn.nfc', 'NFC', 'text')
    ]),
    g('body', '机身', [
      f('body.caseSize', '表壳尺寸', 'text'),
      f('body.material', '表壳材质', 'text'),
      f('body.weight', '重量', 'number', 'g', 'down'),
      f('body.water', '防水等级', 'text')
    ]),
    g('strap', '表带', [
      f('strap.material', '材质', 'text'),
      f('strap.width', '宽度', 'number', 'mm', 'up')
    ])
  ]),

  cat('earbuds', '智能耳机', [
    g('body', '类型', [
      f('body.type', '佩戴类型', 'text'),
      f('body.weight', '单耳重量', 'number', 'g', 'down'),
      f('body.water', '防水等级', 'text')
    ]),
    g('sound', '音质', [
      f('sound.driver', '驱动单元', 'text'),
      f('sound.freq', '频率响应', 'text'),
      f('sound.impedance', '阻抗', 'number', 'Ω', 'up'),
      f('sound.codec', '音频编码', 'text')
    ]),
    g('anc', '降噪', [
      f('anc.depth', '降噪深度', 'number', 'dB', 'up'),
      f('anc.transparency', '通透模式', 'text')
    ]),
    g('mic', '麦克风', [
      f('mic.count', '麦克风数量', 'number', '个', 'up'),
      f('mic.callNoise', '通话降噪', 'text')
    ]),
    g('battery', '续航', [
      f('battery.single', '单次续航', 'number', '小时', 'up'),
      f('battery.total', '总续航', 'number', '小时', 'up'),
      f('battery.charge', '充电方式', 'text')
    ]),
    g('conn', '连接', [
      f('conn.bluetooth', '蓝牙', 'text'),
      f('conn.multipoint', '多设备连接', 'text'),
      f('conn.detect', '佩戴检测', 'text')
    ])
  ])
]

/* ============ 种子产品 ============ */

let seq = 0
const P = (
  categoryId: string,
  brand: string,
  model: string,
  price: number | null,
  values: Record<string, ParamValue>,
  extra: Partial<Product> = {}
): Product => ({
  categoryId,
  brand,
  model,
  price,
  values,
  createdAt: now + seq++,
  updatedAt: now,
  ...extra
})

export const seedProducts = (): Product[] => [
  /* ---------- 手机 ---------- */
  P('phone', 'Apple', 'iPhone 16 Pro', 7999, {
    'screen.size': 6.3, 'screen.resolution': '2622×1206', 'screen.ppi': 460, 'screen.refresh': 120,
    'screen.brightness': 2000, 'screen.panel': 'LTPO OLED',
    'perf.soc': 'A18 Pro', 'perf.process': 3, 'perf.ram': 8, 'perf.storage': 256, 'perf.gpu': '6 核 GPU',
    'camera.main': 48, 'camera.aperture': 'f/1.78', 'camera.sensor': 'Sony IMX903', 'camera.ultrawide': 48,
    'camera.telephoto': 12, 'camera.zoom': 5, 'camera.front': 12,
    'battery.capacity': 3582, 'battery.wired': 27, 'battery.wireless': 25,
    'body.thickness': 8.25, 'body.weight': 199, 'body.material': '钛金属',
    'other.ip': 'IP68', 'other.os': 'iOS 18', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.3',
    'other.nfc': '支持', 'other.usb': 'USB-C 3.0'
  }, { releaseDate: '2024-09-20', recommend: 'iOS 生态用户', image: '/products/iphone-16-pro.jpg' }),

  P('phone', 'Apple', 'iPhone 16 Pro Max', 9999, {
    'screen.size': 6.9, 'screen.resolution': '2868×1320', 'screen.ppi': 460, 'screen.refresh': 120,
    'screen.brightness': 2000, 'screen.panel': 'LTPO OLED',
    'perf.soc': 'A18 Pro', 'perf.process': 3, 'perf.ram': 8, 'perf.storage': 256, 'perf.gpu': '6 核 GPU',
    'camera.main': 48, 'camera.aperture': 'f/1.78', 'camera.sensor': 'Sony IMX903', 'camera.ultrawide': 48,
    'camera.telephoto': 12, 'camera.zoom': 5, 'camera.front': 12,
    'battery.capacity': 4685, 'battery.wired': 30, 'battery.wireless': 25,
    'body.thickness': 8.25, 'body.weight': 227, 'body.material': '钛金属',
    'other.ip': 'IP68', 'other.os': 'iOS 18', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.3',
    'other.nfc': '支持', 'other.usb': 'USB-C 3.0'
  }, { releaseDate: '2024-09-20', recommend: '大屏长续航', image: '/products/iphone-16-pro-max.jpg' }),

  P('phone', 'Samsung', 'Galaxy S25 Ultra', 9699, {
    'screen.size': 6.9, 'screen.resolution': '3120×1440', 'screen.ppi': 498, 'screen.refresh': 120,
    'screen.brightness': 2600, 'screen.panel': 'Dynamic AMOLED 2X',
    'perf.soc': '骁龙 8 至尊版', 'perf.process': 3, 'perf.ram': 12, 'perf.storage': 256, 'perf.gpu': 'Adreno 830',
    'camera.main': 200, 'camera.aperture': 'f/1.7', 'camera.sensor': 'Samsung HP2', 'camera.ultrawide': 50,
    'camera.telephoto': 50, 'camera.zoom': 5, 'camera.front': 12,
    'battery.capacity': 5000, 'battery.wired': 45, 'battery.wireless': 15,
    'body.thickness': 8.2, 'body.weight': 218, 'body.material': '钛金属',
    'other.ip': 'IP68', 'other.os': 'Android 15', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.4',
    'other.nfc': '支持', 'other.usb': 'USB-C 3.2'
  }, { releaseDate: '2025-02-07', recommend: '长焦与手写笔', image: '/products/galaxy-s25-ultra.jpg' }),

  P('phone', '小米', '小米 15 Pro', 5299, {
    'screen.size': 6.73, 'screen.resolution': '3200×1440', 'screen.ppi': 522, 'screen.refresh': 120,
    'screen.brightness': 3200, 'screen.panel': 'LTPO AMOLED',
    'perf.soc': '骁龙 8 至尊版', 'perf.process': 3, 'perf.ram': 12, 'perf.storage': 256, 'perf.gpu': 'Adreno 830',
    'camera.main': 50, 'camera.aperture': 'f/1.44', 'camera.sensor': '光影猎人 900', 'camera.ultrawide': 50,
    'camera.telephoto': 50, 'camera.zoom': 5, 'camera.front': 32,
    'battery.capacity': 6100, 'battery.wired': 90, 'battery.wireless': 50,
    'body.thickness': 8.35, 'body.weight': 213, 'body.material': '玻璃',
    'other.ip': 'IP68', 'other.os': 'Android 15', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.4',
    'other.nfc': '支持', 'other.usb': 'USB-C 3.2'
  }, { releaseDate: '2024-10-29', recommend: '性价比旗舰', image: '/products/xiaomi-15-pro.jpg' }),

  P('phone', '华为', 'Mate 70 Pro', 6499, {
    'screen.size': 6.9, 'screen.resolution': '2832×1316', 'screen.ppi': 460, 'screen.refresh': 120,
    'screen.brightness': 2500, 'screen.panel': 'LTPO OLED',
    'perf.soc': '麒麟 9020', 'perf.ram': 12, 'perf.storage': 256,
    'camera.main': 50, 'camera.aperture': 'f/1.4-4.0', 'camera.ultrawide': 40,
    'camera.telephoto': 48, 'camera.zoom': 4, 'camera.front': 13,
    'battery.capacity': 5500, 'battery.wired': 100, 'battery.wireless': 80,
    'body.thickness': 8.3, 'body.weight': 221, 'body.material': '玻璃',
    'other.ip': 'IP69', 'other.os': 'HarmonyOS 4.3', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.2',
    'other.nfc': '支持', 'other.usb': 'USB-C'
  }, { releaseDate: '2024-11-26', recommend: '影像与信号', image: '/products/mate-70-pro.jpg' }),

  P('phone', 'vivo', 'X200 Pro', 5999, {
    'screen.size': 6.78, 'screen.resolution': '2800×1260', 'screen.ppi': 452, 'screen.refresh': 120,
    'screen.brightness': 4500, 'screen.panel': 'LTPO AMOLED',
    'perf.soc': '天玑 9400', 'perf.process': 3, 'perf.ram': 16, 'perf.storage': 512,
    'camera.main': 50, 'camera.aperture': 'f/1.57', 'camera.sensor': 'LYT-818', 'camera.ultrawide': 50,
    'camera.telephoto': 200, 'camera.zoom': 3.7, 'camera.front': 32,
    'battery.capacity': 6000, 'battery.wired': 90, 'battery.wireless': 30,
    'body.thickness': 8.2, 'body.weight': 223, 'body.material': '玻璃',
    'other.ip': 'IP69', 'other.os': 'Android 15', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.4',
    'other.nfc': '支持', 'other.usb': 'USB-C 3.2'
  }, { releaseDate: '2024-10-14', recommend: '长焦拍摄', image: '/products/vivo-x200-pro.jpg' }),

  P('phone', 'OPPO', 'Find X8 Pro', 6499, {
    'screen.size': 6.78, 'screen.resolution': '2780×1264', 'screen.ppi': 450, 'screen.refresh': 120,
    'screen.brightness': 4500, 'screen.panel': 'LTPO AMOLED',
    'perf.soc': '天玑 9400', 'perf.process': 3, 'perf.ram': 16, 'perf.storage': 256,
    'camera.main': 50, 'camera.aperture': 'f/1.6', 'camera.ultrawide': 50,
    'camera.telephoto': 50, 'camera.zoom': 6, 'camera.front': 32,
    'battery.capacity': 5910, 'battery.wired': 80, 'battery.wireless': 50,
    'body.thickness': 8.24, 'body.weight': 215, 'body.material': '玻璃',
    'other.ip': 'IP69', 'other.os': 'Android 15', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.4',
    'other.nfc': '支持', 'other.usb': 'USB-C'
  }, { releaseDate: '2024-10-24', recommend: '双潜望长焦', image: '/products/oppo-find-x8-pro.jpg' }),

  P('phone', '一加', '一加 13', 4499, {
    'screen.size': 6.82, 'screen.resolution': '3168×1440', 'screen.ppi': 510, 'screen.refresh': 120,
    'screen.brightness': 4500, 'screen.panel': 'LTPO AMOLED',
    'perf.soc': '骁龙 8 至尊版', 'perf.process': 3, 'perf.ram': 12, 'perf.storage': 256, 'perf.gpu': 'Adreno 830',
    'camera.main': 50, 'camera.aperture': 'f/1.6', 'camera.ultrawide': 50,
    'camera.telephoto': 50, 'camera.zoom': 3, 'camera.front': 32,
    'battery.capacity': 6000, 'battery.wired': 100, 'battery.wireless': 50,
    'body.thickness': 8.5, 'body.weight': 210, 'body.material': '玻璃',
    'other.ip': 'IP69', 'other.os': 'Android 15', 'other.wifi': 'Wi-Fi 7', 'other.bluetooth': '5.4',
    'other.nfc': '支持', 'other.usb': 'USB-C'
  }, { releaseDate: '2024-10-31', recommend: '性能与快充' }),

  /* ---------- 折叠屏 ---------- */
  P('fold', 'Samsung', 'Galaxy Z Fold6', 13999, {
    'fold.type': '横向内折', 'fold.hinge': '水滴铰链', 'fold.innerSize': 7.6, 'fold.innerRefresh': 120,
    'fold.outerSize': 6.3, 'fold.foldedThickness': 12.1, 'fold.openThickness': 5.6,
    'perf.soc': '骁龙 8 Gen 3', 'perf.process': 4, 'perf.ram': 12, 'perf.storage': 256,
    'camera.main': 50, 'camera.ultrawide': 12, 'camera.telephoto': 10, 'camera.front': 10,
    'battery.capacity': 4400, 'battery.wired': 25, 'battery.wireless': 15,
    'body.weight': 239, 'other.ip': 'IP48'
  }, { releaseDate: '2024-07-24', recommend: '大屏多任务' }),

  P('fold', '华为', 'Mate X6', 12999, {
    'fold.type': '横向内折', 'fold.hinge': '玄武水滴铰链', 'fold.innerSize': 7.93, 'fold.innerRefresh': 120,
    'fold.outerSize': 6.45, 'fold.foldedThickness': 9.85, 'fold.openThickness': 4.6,
    'perf.soc': '麒麟 9020', 'perf.ram': 12, 'perf.storage': 256,
    'camera.main': 50, 'camera.ultrawide': 40, 'camera.telephoto': 48, 'camera.front': 8,
    'battery.capacity': 5110, 'battery.wired': 66, 'battery.wireless': 50,
    'body.weight': 239, 'other.ip': 'IPX8'
  }, { releaseDate: '2024-11-26', recommend: '轻薄折叠', image: '/products/mate-xt-fold.jpg' }),

  P('fold', 'vivo', 'X Fold3 Pro', 9999, {
    'fold.type': '横向内折', 'fold.hinge': '碳纤维铰链', 'fold.innerSize': 8.03, 'fold.innerRefresh': 120,
    'fold.outerSize': 6.53, 'fold.foldedThickness': 11.2, 'fold.openThickness': 5.2,
    'perf.soc': '骁龙 8 Gen 3', 'perf.process': 4, 'perf.ram': 16, 'perf.storage': 512,
    'camera.main': 50, 'camera.ultrawide': 50, 'camera.telephoto': 64, 'camera.front': 32,
    'battery.capacity': 5700, 'battery.wired': 100, 'battery.wireless': 50,
    'body.weight': 236, 'other.ip': 'IPX8'
  }, { releaseDate: '2024-03-26', recommend: '折叠影像旗舰' }),

  P('fold', '荣耀', 'Magic V3', 9999, {
    'fold.type': '横向内折', 'fold.hinge': '钛合金铰链', 'fold.innerSize': 7.92, 'fold.innerRefresh': 120,
    'fold.outerSize': 6.43, 'fold.foldedThickness': 9.6, 'fold.openThickness': 4.5,
    'perf.soc': '骁龙 8 Gen 3', 'perf.process': 4, 'perf.ram': 16, 'perf.storage': 512,
    'camera.main': 50, 'camera.ultrawide': 12, 'camera.telephoto': 40, 'camera.front': 16,
    'battery.capacity': 5150, 'battery.wired': 66, 'battery.wireless': 50,
    'body.weight': 226, 'other.ip': 'IPX8'
  }, { releaseDate: '2024-07-12', recommend: '轻薄折叠', image: '/products/honor-magic-v3.jpg' }),

  /* ---------- 电脑 ---------- */
  P('laptop', 'Apple', 'MacBook Air 13 M4', 7999, {
    'cpu.model': 'Apple M4', 'cpu.cores': 10, 'cpu.threads': 10, 'cpu.process': 3,
    'gpu.model': '8 核 GPU', 'gpu.vram': null,
    'mem.ram': 16, 'mem.type': '统一内存', 'mem.freq': null,
    'store.capacity': 256, 'store.type': 'NVMe SSD',
    'screen.size': 13.6, 'screen.resolution': '2560×1664', 'screen.refresh': 60, 'screen.brightness': 500,
    'screen.gamut': 'P3', 'screen.touch': '不支持',
    'battery.capacity': 53.8, 'battery.endurance': 18, 'battery.charge': 35,
    'body.weight': 1.24, 'body.thickness': 11.3, 'body.material': '铝合金',
    'ports.usbA': 0, 'ports.usbC': 2, 'ports.hdmi': '无', 'ports.thunderbolt': '2×雷电 4', 'ports.card': '无', 'ports.lan': '无',
    'other.wifi': 'Wi-Fi 6E', 'other.bluetooth': '5.3', 'other.os': 'macOS'
  }, { releaseDate: '2025-03-12', recommend: '轻办公与学生', image: '/products/macbook-air-m3.jpg' }),

  P('laptop', 'Apple', 'MacBook Pro 14 M4 Pro', 14999, {
    'cpu.model': 'Apple M4 Pro', 'cpu.cores': 12, 'cpu.threads': 12, 'cpu.process': 3,
    'gpu.model': '16 核 GPU', 'gpu.vram': null,
    'mem.ram': 24, 'mem.type': '统一内存',
    'store.capacity': 512, 'store.type': 'NVMe SSD',
    'screen.size': 14.2, 'screen.resolution': '3024×1964', 'screen.refresh': 120, 'screen.brightness': 1600,
    'screen.gamut': 'P3', 'screen.touch': '不支持',
    'battery.capacity': 72.4, 'battery.endurance': 22, 'battery.charge': 96,
    'body.weight': 1.6, 'body.thickness': 15.5, 'body.material': '铝合金',
    'ports.usbA': 0, 'ports.usbC': 3, 'ports.hdmi': '有', 'ports.thunderbolt': '3×雷电 5', 'ports.card': 'SD 卡', 'ports.lan': '无',
    'other.wifi': 'Wi-Fi 6E', 'other.bluetooth': '5.3', 'other.os': 'macOS'
  }, { releaseDate: '2024-11-08', recommend: '剪辑与开发', image: '/products/macbook-pro-16.jpg' }),

  P('laptop', '联想', 'ThinkPad X1 Carbon Gen 12', 10999, {
    'cpu.model': '酷睿 Ultra 7 155U', 'cpu.cores': 12, 'cpu.threads': 14, 'cpu.base': 1.7, 'cpu.boost': 4.8,
    'cpu.process': 4, 'cpu.tdp': 15,
    'gpu.model': 'Intel 核显', 'gpu.vram': null,
    'mem.ram': 32, 'mem.type': 'LPDDR5x', 'mem.freq': 6400, 'mem.slots': 0,
    'store.capacity': 512, 'store.type': 'NVMe SSD',
    'screen.size': 14, 'screen.resolution': '2880×1800', 'screen.refresh': 120, 'screen.brightness': 400,
    'screen.gamut': '100% sRGB', 'screen.touch': '可选',
    'battery.capacity': 57, 'battery.endurance': 12, 'battery.charge': 65,
    'body.weight': 1.09, 'body.thickness': 14.96, 'body.material': '碳纤维',
    'ports.usbA': 2, 'ports.usbC': 2, 'ports.hdmi': '有', 'ports.thunderbolt': '2×雷电 4', 'ports.card': '无', 'ports.lan': '无',
    'other.wifi': 'Wi-Fi 6E', 'other.bluetooth': '5.3', 'other.os': 'Windows 11'
  }, { releaseDate: '2023-12-15', recommend: '商务办公', image: '/products/thinkpad-x1-carbon.jpg' }),

  P('laptop', '华为', 'MateBook X Pro 2024', 11999, {
    'cpu.model': '酷睿 Ultra 9 185H', 'cpu.cores': 16, 'cpu.threads': 22, 'cpu.base': 2.0, 'cpu.boost': 5.1,
    'cpu.process': 4, 'cpu.tdp': 45,
    'gpu.model': 'Intel Arc GPU', 'gpu.vram': null,
    'mem.ram': 32, 'mem.type': 'LPDDR5x', 'mem.freq': 6400,
    'store.capacity': 1024, 'store.type': 'NVMe SSD',
    'screen.size': 14.2, 'screen.resolution': '3120×2080', 'screen.refresh': 120, 'screen.brightness': 1000,
    'screen.gamut': 'P3', 'screen.touch': '支持',
    'battery.capacity': 70, 'battery.endurance': 10, 'battery.charge': 100,
    'body.weight': 1.33, 'body.thickness': 14.5, 'body.material': '铝合金',
    'ports.usbA': 0, 'ports.usbC': 2, 'ports.hdmi': '无', 'ports.thunderbolt': '1×雷电 4', 'ports.card': '无', 'ports.lan': '无',
    'other.wifi': 'Wi-Fi 6E', 'other.bluetooth': '5.3', 'other.os': 'Windows 11'
  }, { releaseDate: '2024-04-24', recommend: '轻薄旗舰', image: '/products/matebook-x-pro.jpg' }),

  /* ---------- 平板 ---------- */
  P('tablet', 'Apple', 'iPad Pro 11 M4', 8999, {
    'screen.size': 11, 'screen.resolution': '2420×1668', 'screen.ppi': 264, 'screen.refresh': 120,
    'screen.brightness': 1600, 'screen.panel': 'Ultra Retina XDR OLED',
    'perf.soc': 'Apple M4', 'perf.process': 3, 'perf.ram': 8, 'perf.storage': 256,
    'camera.main': 12, 'camera.front': 12,
    'battery.capacity': 31.29, 'battery.charge': 20, 'battery.endurance': 10,
    'body.thickness': 5.3, 'body.weight': 444,
    'other.stylus': 'Apple Pencil Pro', 'other.keyboard': '妙控键盘', 'other.cellular': '可选',
    'other.wifi': 'Wi-Fi 6E', 'other.usb': 'USB-C 雷电 4'
  }, { releaseDate: '2024-05-15', recommend: '绘画与生产力', image: '/products/ipad-pro-13.jpg' }),

  P('tablet', 'Apple', 'iPad Air 11 M3', 4799, {
    'screen.size': 11, 'screen.resolution': '2360×1640', 'screen.ppi': 264, 'screen.refresh': 60,
    'screen.brightness': 500, 'screen.panel': 'Liquid Retina IPS',
    'perf.soc': 'Apple M3', 'perf.process': 3, 'perf.ram': 8, 'perf.storage': 128,
    'camera.main': 12, 'camera.front': 12,
    'battery.capacity': 28.93, 'battery.charge': 20, 'battery.endurance': 10,
    'body.thickness': 6.1, 'body.weight': 460,
    'other.stylus': 'Apple Pencil Pro', 'other.keyboard': '妙控键盘', 'other.cellular': '可选',
    'other.wifi': 'Wi-Fi 6E', 'other.usb': 'USB-C'
  }, { releaseDate: '2025-03-12', recommend: '影音与轻办公', image: '/products/ipad-mini.jpg' }),

  P('tablet', '华为', 'MatePad Pro 13.2', 5699, {
    'screen.size': 13.2, 'screen.resolution': '2880×1920', 'screen.ppi': 262, 'screen.refresh': 144,
    'screen.brightness': 1000, 'screen.panel': 'OLED',
    'perf.soc': '麒麟 9000W', 'perf.ram': 12, 'perf.storage': 256,
    'camera.main': 13, 'camera.front': 16,
    'battery.capacity': 10100, 'battery.charge': 88, 'battery.endurance': 11,
    'body.thickness': 5.5, 'body.weight': 580,
    'other.stylus': 'M-Pencil 三代', 'other.keyboard': '磁吸键盘', 'other.cellular': '可选',
    'other.wifi': 'Wi-Fi 6', 'other.usb': 'USB-C'
  }, { releaseDate: '2024-09-10', recommend: '大屏创作' }),

  /* ---------- 手表 ---------- */
  P('watch', 'Apple', 'Watch Series 10 46mm', 3199, {
    'screen.size': 1.96, 'screen.resolution': '496×416', 'screen.ppi': 326, 'screen.brightness': 2000,
    'hw.chip': 'S10 SiP', 'hw.ram': 1, 'hw.storage': 64,
    'hw.sensors': '心率 / 血氧 / ECG / 体温', 'hw.gps': '双频 GPS',
    'battery.capacity': 300, 'battery.endurance': 1, 'battery.charge': '磁吸快充',
    'conn.bluetooth': '5.3', 'conn.wifi': '支持', 'conn.cellular': '可选', 'conn.nfc': '支持',
    'body.caseSize': '46mm', 'body.material': '铝金属', 'body.weight': 36.4, 'body.water': '50 米防水',
    'strap.material': '氟橡胶', 'strap.width': 22
  }, { releaseDate: '2024-09-20', recommend: 'iPhone 用户', image: '/products/apple-watch-ultra.jpg' }),

  P('watch', '华为', 'Watch GT5 Pro 46mm', 2488, {
    'screen.size': 1.43, 'screen.resolution': '466×466', 'screen.ppi': 326, 'screen.brightness': 1000,
    'hw.chip': '麒麟 A2', 'hw.ram': 0.5, 'hw.storage': 4,
    'hw.sensors': '心率 / 血氧 / ECG / 体温', 'hw.gps': '双频 GPS',
    'battery.capacity': 524, 'battery.endurance': 14, 'battery.charge': '无线充电',
    'conn.bluetooth': '5.2', 'conn.wifi': '不支持', 'conn.cellular': '不支持', 'conn.nfc': '支持',
    'body.caseSize': '46mm', 'body.material': '钛金属', 'body.weight': 53, 'body.water': '5ATM',
    'strap.material': '氟橡胶', 'strap.width': 22
  }, { releaseDate: '2024-09-19', recommend: '长续航运动' }),

  P('watch', 'Samsung', 'Galaxy Watch7 44mm', 2299, {
    'screen.size': 1.5, 'screen.resolution': '480×480', 'screen.ppi': 327, 'screen.brightness': 2000,
    'hw.chip': 'Exynos W1000', 'hw.ram': 2, 'hw.storage': 32,
    'hw.sensors': '心率 / 血氧 / ECG / 体温', 'hw.gps': '双频 GPS',
    'battery.capacity': 425, 'battery.endurance': 1.3, 'battery.charge': '无线充电',
    'conn.bluetooth': '5.3', 'conn.wifi': '支持', 'conn.cellular': '可选', 'conn.nfc': '支持',
    'body.caseSize': '44mm', 'body.material': '铝金属', 'body.weight': 33.8, 'body.water': '5ATM + IP68',
    'strap.material': '氟橡胶', 'strap.width': 20
  }, { releaseDate: '2024-07-24', recommend: '安卓健康监测' }),

  /* ---------- 耳机 ---------- */
  P('earbuds', 'Apple', 'AirPods Pro 2', 1899, {
    'body.type': '入耳式 TWS', 'body.weight': 5.3, 'body.water': 'IP54',
    'sound.driver': '定制高振幅单元', 'sound.freq': '20Hz-20kHz', 'sound.codec': 'SBC / AAC',
    'anc.depth': 48, 'anc.transparency': '支持',
    'mic.count': 4, 'mic.callNoise': '支持',
    'battery.single': 6, 'battery.total': 30, 'battery.charge': 'USB-C / MagSafe',
    'conn.bluetooth': '5.3', 'conn.multipoint': '支持', 'conn.detect': '支持'
  }, { releaseDate: '2023-09-22', recommend: 'iPhone 用户', image: '/products/airpods-pro-2.jpg' }),

  P('earbuds', 'Sony', 'WF-1000XM5', 1899, {
    'body.type': '入耳式 TWS', 'body.weight': 5.9, 'body.water': 'IPX4',
    'sound.driver': '8.4mm 动圈', 'sound.freq': '20Hz-40kHz', 'sound.codec': 'SBC / AAC / LDAC',
    'anc.depth': 40, 'anc.transparency': '支持',
    'mic.count': 6, 'mic.callNoise': '支持',
    'battery.single': 8, 'battery.total': 24, 'battery.charge': 'USB-C / 无线充电',
    'conn.bluetooth': '5.3', 'conn.multipoint': '支持', 'conn.detect': '支持'
  }, { releaseDate: '2023-07-27', recommend: '降噪党' }),

  P('earbuds', '华为', 'FreeBuds Pro 4', 1499, {
    'body.type': '入耳式 TWS', 'body.weight': 5.8, 'body.water': 'IP54',
    'sound.driver': '11mm 动圈', 'sound.freq': '14Hz-48kHz', 'sound.codec': 'SBC / AAC / LDAC / L2HC',
    'anc.depth': 50, 'anc.transparency': '支持',
    'mic.count': 4, 'mic.callNoise': '支持',
    'battery.single': 6.5, 'battery.total': 33, 'battery.charge': 'USB-C / 无线充电',
    'conn.bluetooth': '5.2', 'conn.multipoint': '支持', 'conn.detect': '支持'
  }, { releaseDate: '2024-11-26', recommend: '华为生态', image: '/products/freebuds-pro-4.jpg' })
]
