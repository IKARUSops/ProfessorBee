import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI, OPENAI_MODEL } from '@/lib/openai';

interface SummarizeRequestBody {
  messages: Array<{ role: string; content: string }>;
}

const SUMMARIZE_SYSTEM_PROMPT = `You are a concise research conversation summarizer. Given a conversation between a user and AIRE-Bee (an AI assistant about Dr. Fatima T. Zahra's research), generate a brief summary as 3-5 bullet points. Focus on:
- Key topics discussed
- Main findings or insights shared
- Any action items or follow-ups mentioned

Respond with ONLY the bullet points, each starting with "- ". No other text or formatting.`;

export async function POST(request: NextRequest) {
  try {
    const body: SummarizeRequestBody = await request.json();

    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages array is required and must not be empty' },
        { status: 400 }
      );
    }

    const conversationText = body.messages
      .map((m) => `${m.role === 'user' ? 'User' : 'AIRE-Bee'}: ${m.content}`)
      .join('\n');

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        { role: 'system', content: SUMMARIZE_SYSTEM_PROMPT },
        { role: 'user', content: `Summarize this conversation:\n\n${conversationText}` },
      ],
    });

    const summary = completion.choices?.[0]?.message?.content;

    if (!summary) {
      return NextResponse.json(
        { error: 'Failed to generate summary' },
        { status: 500 }
      );
    }

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('[Summarize API] Error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    return NextResponse.json(
      { error: 'Failed to generate summary', details: errorMessage },
      { status: 500 }
    );
  }
}
