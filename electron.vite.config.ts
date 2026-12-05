import { defineConfig } from 'electron-vite';

export default defineConfig({
    main: {},
    preload: {},
    renderer: {
        server: {
            port: Number(process.env.DRASIL_DEV_PORT) || 5173,
            strictPort: true,
        },
    },
});
