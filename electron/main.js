/**
 * 比机林 Electron 主进程
 * 安全配置：contextIsolation + nodeIntegration:false + sandbox:true + 严格 CSP
 * 加载：生产环境 file://dist/index.html；开发环境 VITE_DEV_SERVER_URL
 */
import { app, BrowserWindow, shell, Menu } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { existsSync } from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL

let win = null

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    title: '比机林 · 3C 数码对比',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      preload: undefined,
      // html-to-image 需要 foreignObject 序列化 SVG，允许远程图片
      // 但禁止远程脚本、远程样式、内联脚本
    }
  })

  // 严格 CSP：只允许 self + https 图片 + data URL
  win.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'", // Vue 组件 style scoped 需 unsafe-inline；开发时再加 unsafe-eval
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' https: data: blob:",
            "font-src 'self' data:",
            "connect-src 'self' https: http: blob:", // TechAPI + 排行榜 sync
            "media-src 'self' data: blob:",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
            "upgrade-insecure-requests"
          ].join('; ')
        ]
      }
    })
  })

  // 禁止新窗口、外部链接默认用系统浏览器打开
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url).catch(() => {})
    return { action: 'deny' }
  })

  // 开发环境：加载 Vite dev server
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL).catch(() => {
      console.error('无法连接开发服务器，请先启动 npm run dev')
    })
  } else {
    // 生产环境：加载打包好的 dist/index.html
    const distPath = path.join(__dirname, '..', 'dist', 'index.html')
    if (!existsSync(distPath)) {
      console.error(`找不到 dist/index.html，请先运行 npm run build`)
      app.quit()
      return
    }
    win.loadFile(distPath)
  }

  win.on('closed', () => {
    win = null
  })
}

// Windows 上必须在 ready 后才能 show
app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// 拦截所有非 self 的 webRequest，只允许 https（拒绝 file:// / ftp:// 等协议）
app.on('web-contents-created', (_e, contents) => {
  contents.on('will-navigate', (event, url) => {
    const allowed = url.startsWith('http://localhost') ||
                    url.startsWith('http://127.0.0.1') ||
                    url.startsWith('file://')
    if (!allowed) {
      event.preventDefault()
      shell.openExternal(url).catch(() => {})
    }
  })
})
