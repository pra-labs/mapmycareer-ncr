import type { NextConfig } from "next";

// Job counts shown in copy, read at build time from the data being deployed
// (npm run build creates data/jobs.db before next build).
function jobStats(): Record<string, string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { DatabaseSync } = (process as any).getBuiltinModule('node:sqlite');
    const db = new DatabaseSync('data/jobs.db', { readOnly: true });
    const row = db
      .prepare("SELECT COUNT(*) AS jobs, COUNT(DISTINCT company) AS companies, SUM(corridor_slug = 'dlf-cyber-city') AS cyber FROM jobs")
      .get();
    db.close();
    return {
      NEXT_PUBLIC_JOB_TOTAL: String(row.jobs),
      NEXT_PUBLIC_COMPANY_TOTAL: String(row.companies),
      NEXT_PUBLIC_CYBER_CITY_JOBS: String(row.cyber),
    };
  } catch (err) {
    console.warn('[next.config] Could not read job counts:', err);
    return {};
  }
}

const nextConfig: NextConfig = {
  env: jobStats(),
  output: "standalone",
  serverExternalPackages: ["node:sqlite"],
  allowedDevOrigins: [
    'localhost',
    'localhost:3000',
    'localhost:3001',
    '127.0.0.1',
    '127.0.0.1:3000',
    '127.0.0.1:3001',
    '192.168.1.39',
    '192.168.1.39:3000',
    '192.168.1.31',
    '192.168.1.31:3001',
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
