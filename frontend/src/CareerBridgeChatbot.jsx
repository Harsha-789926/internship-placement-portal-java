import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_URL = "http://https://careerbridge-backend-f2ea.onrender.com/api/chatbot/message";

function CareerBridgeChatbot({ student }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hi${student?.name ? ` ${student.name}` : ""}! I'm CareerBridge Assistant. Ask me about internships, resumes, interviews, aptitude preparation, skills, or using the portal.`,
    },
  ]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  const sendMessage = async (event) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const skills = Array.isArray(student?.skills)
        ? student.skills.map((item) => item.skillName || item.name || "").filter(Boolean).join(", ")
        : "";

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          studentName: student?.name || "",
          branch: student?.branchName || student?.branch || "",
          skills,
          history: nextMessages.slice(-8),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Unable to get a response. Please try again.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply || "I couldn't generate a response. Please try again." },
      ]);
    } catch (err) {
      setError(err.message || "Unable to connect to CareerBridge Assistant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[100]">
      {open && (
        <section className="mb-3 flex h-[min(560px,calc(100vh-120px))] w-[min(420px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center justify-between bg-indigo-700 px-4 py-3 text-white">
            <div>
              <h3 className="font-bold">CareerBridge Assistant</h3>
              <p className="text-xs text-indigo-100">AI career support</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chatbot" className="rounded-lg px-2 py-1 text-xl hover:bg-indigo-600">×</button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3">
            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[94%] min-w-0 rounded-2xl px-3 py-2 text-sm leading-6 ${
                  message.role === "user"
                    ? "whitespace-pre-wrap rounded-br-md bg-indigo-600 text-white"
                    : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                }`}>
                  {message.role === "user" ? (
                    message.content
                  ) : (
                    <div className="chatbot-markdown break-words">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="mb-2 mt-3 text-base font-bold text-slate-900">{children}</h1>,
                          h2: ({ children }) => <h2 className="mb-2 mt-3 text-[15px] font-bold text-slate-900">{children}</h2>,
                          h3: ({ children }) => <h3 className="mb-1 mt-2 font-bold text-slate-900">{children}</h3>,
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
                          ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>,
                          li: ({ children }) => <li className="pl-0.5">{children}</li>,
                          strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
                          blockquote: ({ children }) => <blockquote className="my-2 border-l-4 border-indigo-300 pl-3 text-slate-600">{children}</blockquote>,
                          hr: () => <hr className="my-3 border-slate-200" />,
                          table: ({ children }) => (
                            <div className="my-2 max-w-full overflow-x-auto rounded-lg border border-slate-200">
                              <table className="w-full border-collapse text-left text-xs">{children}</table>
                            </div>
                          ),
                          thead: ({ children }) => <thead className="bg-indigo-50">{children}</thead>,
                          th: ({ children }) => <th className="border-b border-slate-200 px-2 py-1.5 font-bold text-slate-800">{children}</th>,
                          td: ({ children }) => <td className="border-t border-slate-100 px-2 py-1.5 align-top">{children}</td>,
                          code: ({ children, className }) => (
                            <code className={`${className || ""} rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-indigo-800`}>
                              {children}
                            </code>
                          ),
                          pre: ({ children }) => <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-5 text-slate-100">{children}</pre>,
                          a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer" className="text-indigo-700 underline">{children}</a>,
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="w-fit rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
                Thinking...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && <p className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a career question..."
              maxLength={2000}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close CareerBridge chatbot" : "Open CareerBridge chatbot"}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-700 text-2xl text-white shadow-lg transition hover:scale-105 hover:bg-indigo-800"
        >
          {open ? "×" : "💬"}
        </button>
      </div>
    </div>
  );
}

export default CareerBridgeChatbot;
