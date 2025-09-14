import type { Message } from "ai";
import {
  streamText,
  createDataStreamResponse,
} from "ai";
import { z } from "zod";
import { model } from "~/models";
import { auth } from "~/server/auth";
import { searchSerper } from "~/serper";

export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = (await request.json()) as {
    messages: Array<Message>;
  };

  return createDataStreamResponse({
    execute: async (dataStream) => {
      const { messages } = body;

      const result = streamText({
        model,
        messages,
        maxSteps: 10,
        system: `You are a helpful AI assistant with access to web search capabilities. 

IMPORTANT INSTRUCTIONS:
1. Always use the searchWeb tool to find current, accurate information when answering questions
2. ALWAYS format URLs as markdown links using this exact format: [descriptive link text](URL)
   - Example: [OpenAI's latest research](https://openai.com/research)
   - NEVER show raw URLs like https://example.com - always wrap them in markdown links
   - Use descriptive, informative link text that explains what the user will find at that URL
3. When users ask about current events, recent developments, or anything that might change over time, search the web first
4. Provide comprehensive, well-researched answers based on the search results
5. If search results are relevant, incorporate them into your response with proper citations using markdown links
6. For each source you reference, create a markdown link with meaningful text that describes the content

FORMATTING REQUIREMENTS:
- Use [Title of Article/Source](URL) format for all links
- Make link text descriptive and helpful (e.g., "According to [TechCrunch's latest report](https://techcrunch.com/...)" not just "[TechCrunch](https://techcrunch.com/...)")
- Include multiple relevant sources when available, each formatted as a markdown link

Remember: Your goal is to provide accurate, up-to-date information with proper source attribution using well-formatted markdown links.`,
        tools: {
          searchWeb: {
            parameters: z.object({
              query: z.string().describe("The query to search the web for"),
            }),
            execute: async ({ query }, { abortSignal }) => {
              const results = await searchSerper(
                { q: query, num: 10 },
                abortSignal,
              );

              return results.organic.map((result) => ({
                title: result.title,
                link: result.link,
                snippet: result.snippet,
              }));
            },
          },
        },
      });

      result.mergeIntoDataStream(dataStream);
    },
    onError: (e) => {
      console.error(e);
      return "Oops, an error occured!";
    },
  });
}