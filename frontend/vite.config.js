import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // Cloudflare Pages対応: 相対パスを強制
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // アセットファイル名のハッシュ化を有効化
    rollupOptions: {
      output: {
        // アセットファイルの命名規則を設定
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `assets/images/[name]-[hash][extname]`;
          }
          if (/css/i.test(ext)) {
            return `assets/css/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js'
      }
    }
  },
  server: {
    port: 3000,
    host: true,
    open: '/'
  },
  preview: {
    port: 3000,
    host: true
  },
  css: {
    postcss: './postcss.config.js'
  }
})
