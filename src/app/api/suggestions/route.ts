import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI, OPENAI_MODEL } from '@/lib/openai';

const FALLBACK_SUGGESTIONS = [
  'Tell me more about this',
  "How does this relate to Dr. Zahra's work?",
  'What are the practical implications?',
];

interface SuggestionsRequestBody {
  lastMessage: string;
  conversationContext?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: SuggestionsRequestBody = await request.json();

    if (!body.lastMessage || typeof body.lastMessage !== 'string') {
      return NextResponse.json(
        { error: 'lastMessage is required' },
        { status: 400 }
      );
    }

    const openai = getOpenAI();

    const contextPrompt = body.conversationContext
      ? `Conversation so far: ${body.conversationContext.slice(-500)}\n\n`
      : '';

    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful assistant that generates 3 short follow-up questions based on an AI assistant response about Dr. Fatima T. Zahra\'s research in AI education and child psychology. Return ONLY valid JSON in this exact shape: {"suggestions":["question 1","question 2","question 3"]}. Each question should be concise (under 60 chars).',
        },
        {
          role: 'user',
          content: `${contextPrompt}The assistant just said: "${body.lastMessage.slice(0, 500)}"\n\nGenerate 3 follow-up questions.`,
        },
      ],
    });

    const responseContent = completion.choices?.[0]?.message?.content;

    if (!responseContent) {
      return NextResponse.json({ suggestions: FALLBACK_SUGGESTIONS });
    }

    try {
      // Try to parse as JSON object or array
      let jsonStr = responseContent.trim();
      const jsonBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonBlockMatch) {
        jsonStr = jsonBlockMatch[1].trim();
      }

      const parsed = JSON.parse(jsonStr);

      const suggestionsSource = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.suggestions)
          ? parsed.suggestions
          : [];

      if (suggestionsSource.length > 0) {
        const suggestions = suggestionsSource
          .filter((s: unknown) => typeof s === 'string')
          .slice(0, 3)
          .map((s: string) => s.slice(0, 80));

        if (suggestions.length > 0) {
          return NextResponse.json({ suggestions });
        }
      }

      return NextResponse.json({ suggestions: FALLBACK_SUGGESTIONS });
    } catch {
      return NextResponse.json({ suggestions: FALLBACK_SUGGESTIONS });
    }
  } catch (error) {
    console.error('[Suggestions API] Error:', error);
    return NextResponse.json({ suggestions: FALLBACK_SUGGESTIONS });
  }
}
