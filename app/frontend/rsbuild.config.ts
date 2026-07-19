import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

const API_URL = process.env.API_URL || 'http://localhost:8000/api';

export default defineConfig({
    plugins: [pluginReact()],
    server: {
        host: '0.0.0.0',
        port: 3000,
        proxy: {
            '/api': {
                target: 'http://localhost:8000',
                changeOrigin: true,
                pathRewrite: {
                    '^/api': '',
                },
            },
        },
    },
    html: {
        title: 'WannaPet'
    },
    source: {
        define: {
            API_URL_: JSON.stringify(API_URL)
        }
    }
});
