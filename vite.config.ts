import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Due build separati:
//  - `content`: content script classico (IIFE), iniettato con chrome.scripting.executeScript.
//  - `background`: service worker MV3 (ES module).
// Il CSS della UI è importato con `?inline` e iniettato nello Shadow DOM: nessun file .css è prodotto.
export default defineConfig(({ mode }) => {
  const isBackground = mode === 'background';
  const watch = process.env.PT_DEV === '1';

  return {
    plugins: isBackground ? [] : [react()],
    define: { 'process.env.NODE_ENV': JSON.stringify(watch ? 'development' : 'production') },
    build: {
      outDir: 'dist',
      emptyOutDir: !isBackground,
      sourcemap: false,
      minify: !watch,
      target: 'chrome120',
      cssCodeSplit: false,
      lib: isBackground
        ? { entry: 'src/background/index.ts', formats: ['es'], fileName: () => 'background.js' }
        : { entry: 'src/content/bootstrap.ts', formats: ['iife'], name: 'PixelToolkitContent', fileName: () => 'content.js' },
    },
  };
});
