export default {
  base: './',
  build: {
    outDir: 'dist', assetsInlineLimit: 4000000, chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      chunkFileNames: (c) => (c.name === 'three' ? 'assets/three.js' : 'assets/[name]-[hash].js') } },
  },
};
