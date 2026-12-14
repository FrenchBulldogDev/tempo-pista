import {defineConfig} from "@playwright/test";

export default defineConfig({
  testDir:"test",
  testMatch:"*.spec.js",
  timeout:45000,
  workers:1,
  use:{
    baseURL:process.env.TEMPO_URL || "http://127.0.0.1:8787",
    channel:process.platform === "win32" ? "msedge" : undefined,
    launchOptions:{args:["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream"]}
  },
  webServer:process.env.TEMPO_URL ? undefined :
    {command:"npm run dev",url:"http://127.0.0.1:8787",reuseExistingServer:true}
});
