import { NextRequest, NextResponse } from 'next/server';

interface GenerateImageRequestBody {
  prompt: string;
}

/**
 * Image generation endpoint - DEPRECATED
 * This feature has been removed as per user request.
 * Image generation is no longer supported.
 */
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { error: 'Image generation is no longer supported' },
    { status: 501 }
  );
}
