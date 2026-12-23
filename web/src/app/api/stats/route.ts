import { NextResponse } from 'next/server';
import { getJobsStats } from '@/lib/db';

// Built with each deploy; pralabs.dev reads the job count from here.
export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json({ jobs: getJobsStats().count });
}
