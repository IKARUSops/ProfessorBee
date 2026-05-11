import { NextRequest, NextResponse } from 'next/server';

interface ReadWebRequestBody {
  url: string;
}

/**
 * Read web content endpoint - DEPRECATED
 * This feature has been removed as per user request.
 * Web reading is no longer supported.
 */
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { error: 'Web reading is no longer supported' },
    { status: 501 }
  );
}
