import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Renders an AI reply as neat, structured text (headings, bullet / numbered
 * lists, bold terms, code blocks, tables) — the way ChatGPT or Claude do.
 *
 * Text colour is inherited from the chat bubble, so it works in light and dark
 * themes. Code blocks always use a dark panel so they stay readable.
 */
const components = {
  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,

  h1: ({ children }) => <h3 className="text-base font-bold mt-3 mb-1.5 first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="text-[15px] font-bold mt-3 mb-1.5 first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="text-sm font-bold mt-2.5 mb-1 first:mt-0">{children}</h4>,
  h4: ({ children }) => <h4 className="text-sm font-semibold mt-2 mb-1 first:mt-0">{children}</h4>,

  ul: ({ children }) => <ul className="list-disc pl-5 mb-2 last:mb-0 space-y-1 marker:text-blue-500">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 last:mb-0 space-y-1 marker:text-blue-500 marker:font-semibold">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed pl-0.5">{children}</li>,

  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,

  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline underline-offset-2 hover:text-blue-700">
      {children}
    </a>
  ),

  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-blue-400/70 bg-blue-500/10 pl-3 pr-2 py-1 my-2 rounded-r-lg">
      {children}
    </blockquote>
  ),

  hr: () => <hr className="my-3 border-slate-400/30" />,

  // Inline code vs fenced code block
  code: ({ className, children }) => {
    const isBlock = /language-/.test(className || '')
    if (isBlock) {
      return <code className="font-mono text-[12.5px] leading-relaxed">{children}</code>
    }
    return (
      <code className="font-mono text-[12.5px] px-1.5 py-0.5 rounded-md bg-slate-500/15 text-blue-700 font-medium">
        {children}
      </code>
    )
  },
  pre: ({ children }) => (
    <pre className="my-2 rounded-xl bg-slate-900 text-slate-100 p-3 overflow-x-auto text-[12.5px] leading-relaxed shadow-inner">
      {children}
    </pre>
  ),

  table: ({ children }) => (
    <div className="my-2 overflow-x-auto rounded-lg border border-slate-400/30">
      <table className="w-full text-[13px] border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-slate-500/10">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-1.5 text-left font-semibold border-b border-slate-400/30">{children}</th>,
  td: ({ children }) => <td className="px-3 py-1.5 border-b border-slate-400/20 align-top">{children}</td>,
}

export default function MarkdownMessage({ content }) {
  return (
    <div className="text-sm break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}