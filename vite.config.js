// Vercel supplies the deployed Git revision. Expose only its public prefix.
const revision = process.env.VERCEL_GIT_COMMIT_SHA?.match(/^[0-9a-f]{7}/i)?.[0];

export default {
  define: {
    "import.meta.env.BUILD_ID": JSON.stringify(revision ?? "local"),
  },
  // Keep the engine cacheable when only the circuit, controls or HUD change.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/three/build/three.core.js")) return "three-core";
          if (id.endsWith("/three/build/three.module.js")) return "three-webgl";
        },
      },
    },
  },
};
