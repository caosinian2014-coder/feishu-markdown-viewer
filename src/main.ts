import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import App from './App.vue'
import zh from './locales/zh.json'
import en from './locales/en.json'

// 创建 i18n 实例
const i18n = createI18n({
  allowComposition: true,
  fallbackLocale: 'en',
  fallbackWarn: false,
  formatFallbackMessages: true,
  legacy: false,
  locale: 'zh',
  messages: {
    zh,
    en,
  },
  missingWarn: false,
  silentFallbackWarn: true,
  silentTranslationWarn: true,
})

// 从飞书获取语言设置
bitable.bridge.getLanguage().then((language) => {
  i18n.global.locale.value = language === 'zh' ? 'zh' : 'en'
}).catch(err => console.error('Failed to get language:', err))

const app = createApp(App)

app.use(i18n)

app.config.errorHandler = (err, vm, info) => {
  console.error('App error:', err, vm, info)
}

app.mount('#app')
