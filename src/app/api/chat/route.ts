import { generateText, embed } from "ai";
import { google } from "@ai-sdk/google";
import { Pinecone } from "@pinecone-database/pinecone";
import { personalInfo, experiences, projects, skillGroups } from "@/app/data/portfolio";

export const dynamic = "force-dynamic";

type IncomingMessage = {
  role?: string;
  content?: string;
};

type SafeMessage = {
  role: "user" | "assistant";
  content: string;
};

function getPortfolioSummary(): string {
  const topProjects = projects
    .slice(0, 6)
    .map((p) => `- ${p.title}: ${p.description}`)
    .join("\n");
  const expSummary = experiences
    .map((e) => `- ${e.title} @ ${e.company} (${e.startDate}${e.endDate ? ` - ${e.endDate}` : " - Present"})`)
    .join("\n");
  const skillsSummary = skillGroups
    .map((g) => `- ${g.name}: ${g.skills.map((s) => s.name).join(", ")}`)
    .join("\n");

  return [
    `Name: ${personalInfo.name}`,
    `Title: ${personalInfo.title}`,
    `Bio: ${personalInfo.bio}`,
    `Email: ${personalInfo.email} | GitHub: ${personalInfo.github} | LinkedIn: ${personalInfo.linkedin}`,
    `Experience:\n${expSummary}`,
    `Featured Projects:\n${topProjects}`,
    `Skills:\n${skillsSummary}`,
  ].join("\n\n");
}

function normalizeMessages(raw: unknown): SafeMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m): SafeMessage | null => {
      const msg = m as IncomingMessage;
      const content = typeof msg?.content === "string" ? msg.content.trim() : "";
      if (!content) return null;
      if (msg.role === "user") return { role: "user", content };
      if (msg.role === "assistant" || msg.role === "bot") {
        return { role: "assistant", content };
      }
      return null;
    })
    .filter((m): m is SafeMessage => m !== null);
}

async function retrieveContext(query: string): Promise<string> {
  if (!process.env.PINECONE_API_KEY || !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return "";
  }
  try {
    const { embedding } = await embed({
      model: google.textEmbeddingModel("text-embedding-004"),
      value: query,
    });

    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME || "portfolio-index");
    const queryResponse = await index.query({
      vector: embedding,
      topK: 5,
      includeMetadata: true,
    });

    const matches = queryResponse.matches
      .map((match) => (match.metadata as { text?: string })?.text)
      .filter((text): text is string => Boolean(text));

    return matches.join("\n- ");
  } catch (error) {
    console.error("Pinecone Retrieval Error:", error);
    return "";
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages = normalizeMessages(body?.messages);

    if (messages.length === 0) {
      return Response.json(
        { content: "Ask me anything about Sajid's experience, projects, or skills." },
        { status: 400 }
      );
    }

    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    const query = lastUserMessage?.content ?? "";
    const retrieved = await retrieveContext(query);
    const portfolioSummary = getPortfolioSummary();

    const result = await generateText({
      model: google("gemini-2.5-flash"),
      system: `You are a concise, helpful assistant embedded in Sajid Islam's VS Code-themed portfolio.
Answer clearly and accurately using the portfolio data and retrieved context below. Do not invent facts.
Keep replies brief and direct (plain prose, no hype, no model self-references).

=== PORTFOLIO DATA ===
${portfolioSummary}

${retrieved ? `=== RETRIEVED CONTEXT ===\n- ${retrieved}\n` : ""}`,
      messages,
    });

    return Response.json({ content: result.text });
  } catch (error) {
    console.error("Chat API Error:", error);
    return Response.json(
      {
        content: `I couldn't reach the assistant service just now. Here's a quick summary: ${personalInfo.name} is a ${personalInfo.title} specializing in SQL, Python, Power BI, Tableau, and e-commerce analytics. You can reach him at ${personalInfo.email}.`,
      },
      { status: 200 }
    );
  }
}
