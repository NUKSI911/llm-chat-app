import ReactMarkdown, { type Components } from "react-markdown";
import type { Message } from "ai";

export type MessagePart = NonNullable<
  Message["parts"]
>[number];

interface ChatMessageProps {
  parts: MessagePart[];
  role: string;
  userName: string;
}

const components: Components = {
  // Override default elements with custom styling
  p: ({ children }) => <p className="mb-4 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-4 list-disc pl-4">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 list-decimal pl-4">{children}</ol>,
  li: ({ children }) => <li className="mb-1">{children}</li>,
  code: ({ className, children, ...props }) => (
    <code className={`${className ?? ""}`} {...props}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mb-4 overflow-x-auto rounded-lg bg-gray-700 p-4">
      {children}
    </pre>
  ),
  a: ({ children, ...props }) => (
    <a
      className="text-blue-400 underline"
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  ),
};

const Markdown = ({ children }: { children: string }) => {
  return <ReactMarkdown components={components}>{children}</ReactMarkdown>;
};

export const ChatMessage = ({ parts, role, userName }: ChatMessageProps) => {
  const isAI = role === "assistant";

  const renderMessagePart = (part: MessagePart, index: number) => {
    console.log(part);
    switch (part.type) {
      case "text":
        return (
          <div key={index} className="prose prose-invert max-w-none">
            <Markdown>{part.text}</Markdown>
          </div>
        );
      
      case "tool-invocation":
        const { toolInvocation } = part;
        
        if (toolInvocation.state === "call" || toolInvocation.state === "partial-call") {
          return (
            <div key={index} className="mb-4 rounded-lg border border-gray-600 bg-gray-700 p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-medium text-blue-400">🔧</span>
                <span className="text-sm font-medium text-gray-300">
                  Calling {toolInvocation.toolName}
                </span>
                {toolInvocation.state === "partial-call" && (
                  <span className="text-xs text-gray-500">(in progress)</span>
                )}
              </div>
              <div className="text-xs text-gray-400">
                <strong>Query:</strong> {JSON.stringify(toolInvocation.args, null, 2)}
              </div>
            </div>
          );
        }
        
        if (toolInvocation.state === "result") {
          return (
            <div key={index} className="mb-4 rounded-lg border border-gray-600 bg-gray-700 p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-medium text-green-400">✅</span>
                <span className="text-sm font-medium text-gray-300">
                  {toolInvocation.toolName} completed
                </span>
              </div>
              <div className="text-xs text-gray-400">
                <strong>Found {toolInvocation.result.length} results</strong>
                <div className="mt-2 max-h-32 overflow-y-auto">
                  {toolInvocation.result.map((result: any, resultIndex: number) => (
                    <div key={resultIndex} className="mb-2 border-l-2 border-gray-600 pl-2">
                      <div className="font-medium text-gray-300">{result.title}</div>
                      <div className="text-gray-400">{result.snippet}</div>
                      <a 
                        href={result.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300"
                      >
                        {result.link}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        }
        
        return null;
      
      default:
        // For any other part types we don't handle yet
        return (
          null
          // <div key={index} className="mb-2 text-xs text-gray-500">
          //   Unhandled part type: {part.type}
          // </div>
        );
    }
  };

  return (
    <div className="mb-6">
      <div
        className={`rounded-lg p-4 ${
          isAI ? "bg-gray-800 text-gray-300" : "bg-gray-900 text-gray-300"
        }`}
      >
        <p className="mb-2 text-sm font-semibold text-gray-400">
          {isAI ? "AI" : userName}
        </p>

        {parts.map((part, index) => renderMessagePart(part, index))}
      </div>
    </div>
  );
};
