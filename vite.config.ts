import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything ends up in one dist/index.html, so the game runs by opening a single file.
// Older phones and laptops are common, so new ways of writing JavaScript are turned into older ones.
export default defineConfig({ build: { target: ['chrome87', 'edge88', 'firefox78', 'safari15'] }, plugins: [react(), viteSingleFile()] });
