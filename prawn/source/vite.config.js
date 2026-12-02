export default {
  base: './',
  build: {
    outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000,
    // 짧은 변수 이름이 위챗·더우인 API(wx./tt.)처럼 보여 검사에 걸리지 않게 그 이름은 쓰지 않는다
    minify: 'terser', terserOptions: { mangle: { reserved: ['wx', 'tt', 'qq', 'swan'] } },
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      chunkFileNames: (c) => (c.name === 'three' ? 'assets/three.js' : 'assets/[name]-[hash].js') } },
  },
};
