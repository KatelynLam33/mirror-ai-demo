import { defineConfig } from 'vite';

// 允许通过隧道/自定义域名访问（preview & dev）
// base './'：相对路径，适配 GitHub Pages 子路径部署
export default defineConfig({
  base: './',
  preview: { allowedHosts: true },
  server: { allowedHosts: true },
});
