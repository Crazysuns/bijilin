import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
import { initDB } from './db'

initDB()
  .then(() => createApp(App).mount('#app'))
  .catch((err) => {
    console.error(err)
    document.body.innerHTML = '<pre style="padding:24px;color:#b33">数据库初始化失败：' + String(err) + '</pre>'
  })
