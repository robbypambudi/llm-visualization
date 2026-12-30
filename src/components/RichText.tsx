import type { ReactNode } from 'react'
import { Tex } from './Tex'

const INLINE = /(\$[^$]+\$|\*\*[^*]+\*\*|`[^`]+`)/

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('$')) return <Tex key={i}>{part.slice(1, -1)}</Tex>
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    return <code key={i}>{part.slice(1, -1)}</code>
  })
}

/** One line of exercise markup, without paragraph wrappers. */
export function RichLine({ children }: { children: string }) {
  return <>{inline(children)}</>
}

/** Exercise markup: `$tex$`, `$$tex block$$`, `**bold**`, backtick code, blank line = new paragraph. */
export function RichText({ children }: { children: string }) {
  return (
    <>
      {children.split('\n\n').map((para, i) =>
        para.startsWith('$$') && para.endsWith('$$') ? (
          <Tex key={i} block>
            {para.slice(2, -2)}
          </Tex>
        ) : (
          <p key={i}>{inline(para)}</p>
        ),
      )}
    </>
  )
}
