import { NextRequest } from "next/server";
import { z } from "zod";
import { runMultiAgentOrchestration } from "@/lib/agents/orchestrator";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  logs: z.string().min(20, "Provide at least 20 characters of incident logs or trace data."),
  githubUrl: z.string().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: parsed.error.issues[0]?.message || "Invalid input." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        await runMultiAgentOrchestration({
          rawLogs: parsed.data.logs,
          githubUrl: parsed.data.githubUrl,
          onEvent: (event) => send(event),
        });
      } catch (err) {
        send({
          type: "agent_error",
          agentId: "triage",
          error: err instanceof Error ? err.message : "Orchestration failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
