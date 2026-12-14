import { ask } from "@/lib/assistant";
import { badRequest, handle } from "@/lib/errors";

export const POST = handle(async (req) => {
  if (process.env.AI_ENABLED === "false") throw badRequest("Assistant is turned off");
  const { question } = await req.json();
  const q = String(question ?? "").trim();
  if (!q || q.length > 300) throw badRequest("Ask a question up to 300 characters");
  return ask(q);
});
