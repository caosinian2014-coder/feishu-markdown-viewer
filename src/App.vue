<script lang="ts" setup>
import type { GlobalTheme, GlobalThemeOverrides } from 'naive-ui'
import { darkTheme } from 'naive-ui'
import { ThemeModeType } from '@lark-base-open/js-sdk'
import MarkdownViewer from './views/MarkdownViewer.vue'

const darkThemeOverrides: GlobalThemeOverrides = {
  common: {
    bodyColor: '#1a1a1a',
    primaryColor: '#4C88FF',
  },
}

const lightThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#4C88FF',
  },
}

const theme = ref<GlobalTheme | null>(null)

// 获取初始主题
bitable.bridge.getTheme().then((themeMode) => {
  theme.value = themeMode === ThemeModeType.DARK ? darkTheme : null
}).catch(err => console.error('Failed to get theme:', err))

// 监听主题变化
onMounted(() => {
  const themeOff = bitable.bridge.onThemeChange((event) => {
    theme.value = event.data.theme === ThemeModeType.DARK ? darkTheme : null
  })
  
  onBeforeUnmount(() => {
    themeOff()
  })
})
</script>

<template>
  <n-config-provider
    :theme="theme"
    :theme-overrides="theme === null ? lightThemeOverrides : darkThemeOverrides"
  >
    <n-message-provider>
      <n-dialog-provider>
        <n-notification-provider>
          <div class="app-container">
            <MarkdownViewer />
          </div>
        </n-notification-provider>
      </n-dialog-provider>
    </n-message-provider>
    <n-global-style />
  </n-config-provider>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family:
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    Roboto,
    'Helvetica Neue',
    Arial,
    'Noto Sans',
    sans-serif,
    'Apple Color Emoji',
    'Segoe UI Emoji',
    'Segoe UI Symbol',
    'Noto Color Emoji';
}

#app {
  width: 100%;
  min-height: 100vh;
}

.app-container {
  padding: 16px;
  width: 100%;
  min-height: 100vh;
}

*::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

*::-webkit-scrollbar-track {
  background: transparent;
}

*::-webkit-scrollbar-thumb {
  background-color: rgba(144, 147, 153, 0.3);
  border-radius: 4px;
}

*::-webkit-scrollbar-thumb:hover {
  background-color: rgba(144, 147, 153, 0.5);
}
</style>
