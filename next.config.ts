import type { NextConfig } from "next";
import os from "os";

// Build a list of allowed dev origins:
// - include localhost variants
// - include any non-internal IPv4 addresses on the machine (so other LAN hosts can access)
// - allow adding extra origins via ALLOWED_DEV_ORIGINS (comma-separated)
function getAllowedDevOrigins(port = 3000): string[] {
  const origins = new Set<string>();
  origins.add(`http://localhost:${port}`);
  origins.add(`http://127.0.0.1:${port}`);

  const env = process.env.ALLOWED_DEV_ORIGINS;
  if (env) {
    env.split(",").map(s => s.trim()).filter(Boolean).forEach(o => origins.add(o));
  }

  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    const netInfo = nets[name];
    if (!netInfo) continue;
    for (const iface of netInfo) {
      if (iface.family === "IPv4" && !iface.internal) {
        origins.add(`http://${iface.address}:${port}`);
      }
    }
  }

  return Array.from(origins);
}

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: getAllowedDevOrigins(Number(process.env.PORT || 3000)),
};

export default nextConfig;
