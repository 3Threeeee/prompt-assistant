import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import fs from 'fs'
import { execSync } from 'child_process'

// 自定义插件：构建完成后复制静态资源到dist目录
function copyStaticFilesPlugin() {
  return {
    name: 'copy-static-files',
    closeBundle() {
      // 复制 manifest.json
      fs.copyFileSync('manifest.json', 'dist/manifest.json')

      // 确保 icons 目录存在
      if (!fs.existsSync('dist/icons')) {
        fs.mkdirSync('dist/icons', { recursive: true })
      }

      // 生成图标
      try {
        execSync('node scripts/generate-icons.cjs', { stdio: 'inherit' })
      } catch (e) {
        console.log('图标生成失败，尝试复制现有图标...')
        // 如果生成失败，尝试复制现有图标
        if (fs.existsSync('icons/icon16.png')) {
          fs.copyFileSync('icons/icon16.png', 'dist/icons/icon16.png')
          fs.copyFileSync('icons/icon32.png', 'dist/icons/icon32.png')
          fs.copyFileSync('icons/icon48.png', 'dist/icons/icon48.png')
          fs.copyFileSync('icons/icon128.png', 'dist/icons/icon128.png')
        }
      }

      console.log('✅ 静态资源复制完成')
    }
  }
}

export default defineConfig({
  plugins: [react(), copyStaticFilesPlugin()],
  build: {
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        background: resolve(__dirname, 'src/background.ts'),
        content: resolve(__dirname, 'src/content.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.')
          const ext = info[info.length - 1]
          if (/\.css$/i.test(assetInfo.name)) {
            return 'assets/[name][extname]'
          }
          return 'assets/[name][extname]'
        },
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
  },
})