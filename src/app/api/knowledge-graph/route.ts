import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI, OPENAI_MODEL } from '@/lib/openai';

interface KnowledgeGraphRequestBody {
  topic?: string;
}

interface GraphNode {
  id: string;
  label: string;
  type: 'topic' | 'method' | 'outcome' | 'context';
}

interface GraphEdge {
  source: string;
  target: string;
  label: string;
}

const FALLBACK_GRAPH = {
  nodes: [
    { id: 'fairness', label: 'Algorithmic Fairness', type: 'topic' as const },
    { id: 'child-ai', label: 'Child-AI Interaction', type: 'topic' as const },
    { id: 'culturally-responsive', label: 'Culturally Responsive AI', type: 'topic' as const },
    { id: 'equity-edu', label: 'Equity in Education', type: 'topic' as const },
    { id: 'bias-detection', label: 'Bias Detection Methods', type: 'method' as const },
    { id: 'participatory-design', label: 'Participatory Design', type: 'method' as const },
    { id: 'mixed-methods', label: 'Mixed Methods Research', type: 'method' as const },
    { id: 'inclusive-outcomes', label: 'Inclusive Learning Outcomes', type: 'outcome' as const },
    { id: 'ethical-frameworks', label: 'Ethical AI Frameworks', type: 'outcome' as const },
    { id: 'culturally-adapted', label: 'Culturally Adapted Interventions', type: 'outcome' as const },
    { id: 'edtech-landscape', label: 'EdTech Landscape', type: 'context' as const },
    { id: 'child-development', label: 'Child Development Theory', type: 'context' as const },
    { id: 'social-justice', label: 'Social Justice in Tech', type: 'context' as const },
  ],
  edges: [
    { source: 'fairness', target: 'bias-detection', label: 'addresses' },
    { source: 'child-ai', target: 'participatory-design', label: 'uses' },
    { source: 'culturally-responsive', target: 'participatory-design', label: 'employs' },
    { source: 'equity-edu', target: 'mixed-methods', label: 'investigated via' },
    { source: 'fairness', target: 'ethical-frameworks', label: 'leads to' },
    { source: 'child-ai', target: 'inclusive-outcomes', label: 'aims for' },
    { source: 'culturally-responsive', target: 'culturally-adapted', label: 'produces' },
    { source: 'equity-edu', target: 'inclusive-outcomes', label: 'promotes' },
    { source: 'edtech-landscape', target: 'fairness', label: 'context for' },
    { source: 'child-development', target: 'child-ai', label: 'informs' },
    { source: 'social-justice', target: 'equity-edu', label: 'motivates' },
    { source: 'social-justice', target: 'culturally-responsive', label: 'drives' },
    { source: 'bias-detection', target: 'ethical-frameworks', label: 'supports' },
    { source: 'mixed-methods', target: 'culturally-adapted', label: 'validates' },
  ],
};

export async function POST(request: NextRequest) {
  try {
    let body: KnowledgeGraphRequestBody = {};
    try {
      body = await request.json();
    } catch {
      // Empty body is fine, topic is optional
    }

    const topic = body.topic?.trim();

    const topicInstruction = topic
      ? `Focus the graph specifically on: ${topic}. Include nodes and edges directly related to this topic within Dr. Zahra's research.`
      : 'Cover all major research areas equally.';

    const openai = getOpenAI();

    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'Generate a knowledge graph about Dr. Fatima T. Zahra\'s research areas. Return JSON with \'nodes\' (array of {id, label, type}) and \'edges\' (array of {source, target, label}). Types: topic, method, outcome, context. Focus on: algorithmic fairness, child-AI interaction, culturally responsive AI, equity in education. Return ONLY valid JSON.',
        },
        {
          role: 'user',
          content: `Generate a research knowledge graph. ${topicInstruction}\n\nReturn ONLY valid JSON with this exact structure:\n{"nodes": [{"id": "kebab-case-id", "label": "Display Label", "type": "topic|method|outcome|context"}], "edges": [{"source": "node-id", "target": "node-id", "label": "relationship"}]}\n\nInclude 8-15 nodes and 10-18 edges. Make it a meaningful, interconnected graph showing how research topics, methods, outcomes, and context areas relate.`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const responseContent = completion.choices?.[0]?.message?.content;

    if (!responseContent) {
      return NextResponse.json(FALLBACK_GRAPH);
    }

    try {
      let jsonStr = responseContent.trim();

      // Remove markdown code block wrapping if present
      const jsonBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonBlockMatch) {
        jsonStr = jsonBlockMatch[1].trim();
      }

      const parsed = JSON.parse(jsonStr);

      // Validate structure
      if (
        Array.isArray(parsed.nodes) &&
        Array.isArray(parsed.edges) &&
        parsed.nodes.length > 0
      ) {
        // Validate and clean nodes
        const validTypes = ['topic', 'method', 'outcome', 'context'];
        const nodes: GraphNode[] = parsed.nodes
          .filter(
            (n: Record<string, unknown>) =>
              n.id && n.label && validTypes.includes(n.type)
          )
          .map((n: Record<string, unknown>) => ({
            id: String(n.id),
            label: String(n.label),
            type: n.type as GraphNode['type'],
          }));

        // Validate and clean edges
        const nodeIds = new Set(nodes.map((n) => n.id));
        const edges: GraphEdge[] = parsed.edges
          .filter(
            (e: Record<string, unknown>) =>
              e.source && e.target && nodeIds.has(String(e.source)) && nodeIds.has(String(e.target))
          )
          .map((e: Record<string, unknown>) => ({
            source: String(e.source),
            target: String(e.target),
            label: String(e.label || 'relates to'),
          }));

        if (nodes.length > 0 && edges.length > 0) {
          return NextResponse.json({ nodes, edges });
        }
      }

      return NextResponse.json(FALLBACK_GRAPH);
    } catch {
      return NextResponse.json(FALLBACK_GRAPH);
    }
  } catch (error) {
    console.error('[Knowledge Graph API] Error:', error);
    return NextResponse.json(FALLBACK_GRAPH);
  }
}
