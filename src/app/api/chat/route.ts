import { NextRequest, NextResponse } from 'next/server';
import { AIRE_BEE_SYSTEM_PROMPT } from '@/lib/zai';
import { getOpenAI, OPENAI_MODEL } from '@/lib/openai';
import { db } from '@/lib/db';

/** In-memory conversation history store, keyed by session ID */
const sessionStore = new Map<string, Array<{ role: string; content: string }>>();

/** Maximum number of messages to keep per session */
const MAX_MESSAGES_PER_SESSION = 20;

interface ChatRequestBody {
  message: string;
  sessionId?: string;
  stream?: boolean;
}

interface BeeResponse {
  text: string;
  emotion: string;
  sessionId: string;
}

/**
 * Persist messages to the database for chat history
 */
async function persistMessages(
  sessionId: string,
  userMessage: string,
  assistantText: string,
  emotion: string
) {
  // Upsert the session
  await db.chatSession.upsert({
    where: { sessionId },
    update: { updatedAt: new Date() },
    create: { sessionId },
  });

  // Create user message
  await db.chatMessage.create({
    data: {
      sessionId,
      role: 'user',
      content: userMessage,
    },
  });

  // Create assistant message
  await db.chatMessage.create({
    data: {
      sessionId,
      role: 'assistant',
      content: assistantText,
      emotion,
      sources: null,
    },
  });
}

/**
 * Parse the structured JSON response from the LLM
 */
function parseLLMResponse(responseContent: string): { text: string; emotion: string } {
  try {
    let jsonStr = responseContent.trim();

    // Remove markdown code block wrapping if present
    const jsonBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonBlockMatch) {
      jsonStr = jsonBlockMatch[1].trim();
    }

    const parsed = JSON.parse(jsonStr);

    // Validate the parsed response has required fields
    if (!parsed.text || !parsed.emotion) {
      throw new Error('Missing required fields in response');
    }

    // Validate emotion is one of the allowed values
    const validEmotions = ['happy', 'serious', 'thinking', 'idle'];
    if (!validEmotions.includes(parsed.emotion)) {
      parsed.emotion = 'idle';
    }

    return parsed;
  } catch {
    // If JSON parsing fails, use the raw content as text with idle emotion
    return {
      text: responseContent,
      emotion: 'idle',
    };
  }
}

/**
 * Handle SSE streaming response
 */
async function handleStreamResponse(
  request: NextRequest,
  body: ChatRequestBody
) {
  const userMessage = body.message.trim();
  const sessionId = body.sessionId || crypto.randomUUID();

  // Retrieve or initialize conversation history
  let history = sessionStore.get(sessionId);

  // If not in memory, try loading from database
  if (!history) {
    const dbSession = await db.chatSession.findUnique({
      where: { sessionId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { role: true, content: true },
        },
      },
    });

    if (dbSession) {
      history = dbSession.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      sessionStore.set(sessionId, history);
    } else {
      history = [];
    }
  }

  // Fetch relevant search context (RAG)
  // NOTE: Web search removed - using LLM knowledge only

  // Build enhanced system prompt with search context
  let enhancedPrompt = AIRE_BEE_SYSTEM_PROMPT;

  // Build messages array with enhanced system prompt and history
  const messages = [
    { role: 'system', content: enhancedPrompt },
    ...history,
    { role: 'user', content: userMessage },
  ];

  const openai = getOpenAI();

  const encoder = new TextEncoder();
  let fullContent = '';

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Send initial event to confirm connection
        controller.enqueue(encoder.encode('data: {"type": "connected"}\n\n'));

        // Try streaming completion
        try {
          const completion = await openai.chat.completions.create({
            model: OPENAI_MODEL,
            messages,
            stream: true,
            response_format: { type: 'json_object' },
          });

          for await (const chunk of completion) {
            const token = chunk.choices?.[0]?.delta?.content;
            if (token) {
              fullContent += token;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`)
              );
            }
          }
        } catch {
          // Streaming not supported or failed
        }

        // If streaming produced no content, fall back to non-streaming
        if (!fullContent) {
          try {
            const completion = await openai.chat.completions.create({
              model: OPENAI_MODEL,
              messages,
              response_format: { type: 'json_object' },
            });

            const responseContent = completion.choices?.[0]?.message?.content;
            if (!responseContent) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'No response generated' })}\n\n`)
              );
              controller.close();
              return;
            }

            fullContent = responseContent;
            // Stream the full content token by token as fallback
            for (let i = 0; i < fullContent.length; i += 3) {
              const token = fullContent.slice(i, Math.min(i + 3, fullContent.length));
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`)
              );
            }
          } catch (fallbackError) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'Failed to generate response' })}\n\n`)
            );
            controller.close();
            return;
          }
        }

        // Parse the full response
        const parsedResponse = parseLLMResponse(fullContent);

        // Update conversation history (in-memory)
        history!.push({ role: 'user', content: userMessage });
        history!.push({ role: 'assistant', content: fullContent });

        // Trim history if it exceeds the maximum
        if (history!.length > MAX_MESSAGES_PER_SESSION) {
          history = history!.slice(-MAX_MESSAGES_PER_SESSION);
        }

        sessionStore.set(sessionId, history!);

        // Persist messages to database (non-blocking)
        persistMessages(sessionId, userMessage, parsedResponse.text, parsedResponse.emotion).catch((err) => {
          console.warn('[Chat API] Failed to persist messages:', err);
        });

        // Send done event with emotion
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: 'done',
              emotion: parsedResponse.emotion,
              text: parsedResponse.text,
              sessionId,
            })}\n\n`
          )
        );

        controller.close();
      } catch (error) {
        console.error('[Chat API] Stream error:', error);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: 'error', message: 'Failed to generate response' })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}

/**
 * POST /api/chat
 * Main conversation endpoint for the AIRE-Bee chatbot.
 * Accepts a message and optional sessionId, returns a bee-themed response
 * with text, emotion, and sessionId.
 * Supports both regular JSON responses and SSE streaming.
 */
export async function POST(request: NextRequest) {
  try {
    const body: ChatRequestBody = await request.json();

    if (!body.message || typeof body.message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required and must be a string' },
        { status: 400 }
      );
    }

    const userMessage = body.message.trim();
    if (userMessage.length === 0) {
      return NextResponse.json(
        { error: 'Message cannot be empty' },
        { status: 400 }
      );
    }

    if (userMessage.length > 2000) {
      return NextResponse.json(
        { error: 'Message is too long (max 2000 characters)' },
        { status: 400 }
      );
    }

    // If streaming is requested, use SSE
    if (body.stream) {
      return handleStreamResponse(request, body);
    }

    // Otherwise, use the original non-streaming response
    const sessionId = body.sessionId || crypto.randomUUID();

    // Retrieve or initialize conversation history
    let history = sessionStore.get(sessionId);

    // If not in memory, try loading from database
    if (!history) {
      const dbSession = await db.chatSession.findUnique({
        where: { sessionId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            select: { role: true, content: true },
          },
        },
      });

      if (dbSession) {
        history = dbSession.messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));
        sessionStore.set(sessionId, history);
      } else {
        history = [];
      }
    }

    // Fetch relevant search context (RAG)
    const { context: searchContext, sources } = await getSearchContext(userMessage);

    // Build enhanced system prompt with search context
    let enhancedPrompt = AIRE_BEE_SYSTEM_PROMPT;
    if (searchContext) {
      enhancedPrompt += `\n\nRelevant web search results about Dr. Zahra and AIRELab:\n${searchContext}\n\nUse this context to provide accurate, factual responses. Always cite specific details from this context when available.`;
    }

    // Build messages array with enhanced system prompt and history
    const messages = [
      { role: 'system', content: enhancedPrompt },
      ...history,
      { role: 'user', content: userMessage },
    ];

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages,
      response_format: { type: 'json_object' },
    });

    // Extract the response content
    const responseContent = completion.choices?.[0]?.message?.content;

    if (!responseContent) {
      return NextResponse.json(
        { error: 'No response generated from AI model' },
        { status: 500 }
      );
    }

    // Parse the structured JSON response from the LLM
    const parsedResponse = parseLLMResponse(responseContent);

    // Update conversation history (in-memory)
    history.push({ role: 'user', content: userMessage });
    history.push({ role: 'assistant', content: responseContent });

    // Trim history if it exceeds the maximum
    if (history.length > MAX_MESSAGES_PER_SESSION) {
      history = history.slice(-MAX_MESSAGES_PER_SESSION);
    }

    sessionStore.set(sessionId, history);

    // Persist messages to database (non-blocking)
    persistMessages(sessionId, userMessage, parsedResponse.text, parsedResponse.emotion).catch((err) => {
      console.warn('[Chat API] Failed to persist messages:', err);
    });

    const beeResponse: BeeResponse = {
      text: parsedResponse.text,
      emotion: parsedResponse.emotion,
      sessionId,
    };

    return NextResponse.json(beeResponse);
  } catch (error) {
    console.error('[Chat API] Error:', error);

    const errorMessage =
      error instanceof Error ? error.message : 'An unexpected error occurred';

    return NextResponse.json(
      { error: 'Failed to process chat request', details: errorMessage },
      { status: 500 }
    );
  }
}
