import { NextRequest, NextResponse } from 'next/server';

interface KnowledgeRequestBody {
  query: string;
  num?: number;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

/**
 * POST /api/knowledge
 * Web search endpoint - DEPRECATED
 * This feature has been removed as per user request.
 * Web search is no longer supported.
 */
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { error: 'Web search is no longer supported' },
    { status: 501 }
  );
}
