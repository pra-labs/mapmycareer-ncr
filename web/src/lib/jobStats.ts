// Values are inlined at build time by next.config.ts. Without a build (tests) the copy stays generic.
const format = (value: string | undefined) => (value ? Number(value).toLocaleString('en-IN') : 'all');

export const JOB_TOTAL = format(process.env.NEXT_PUBLIC_JOB_TOTAL);
export const COMPANY_TOTAL = format(process.env.NEXT_PUBLIC_COMPANY_TOTAL);
export const CYBER_CITY_JOBS = format(process.env.NEXT_PUBLIC_CYBER_CITY_JOBS);

export const BANNER_MESSAGE = `🚀 ${JOB_TOTAL} verified live tech jobs across Bengaluru, NCR & Hyderabad mapped with campus accuracy!`;
