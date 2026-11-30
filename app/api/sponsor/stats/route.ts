import { NextResponse } from 'next/server';
import { getSponsorshipStats } from '@/lib/services/sponsorship-stats.service';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function GET() {
  try {
    const stats = await getSponsorshipStats();

    return NextResponse.json(
      {
        success: true,
        data: stats,
      },
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching sponsorship stats:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch sponsorship statistics',
      },
      {
        status: 500,
        headers: corsHeaders,
      }
    );
  }
}
