import { useEffect, useRef } from 'react'

export function ManualCopy({ text, caption = false }: { text: string; caption?: boolean }) {
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    field.current?.focus()
    field.current?.select()
    field.current?.scrollIntoView({ block: 'center' })
  }, [text])

  return (
    <label className="manual-copy">
      <strong>Couldn’t copy automatically.</strong>
      <span>{navigator.maxTouchPoints > 0 ? 'Press and hold to copy the selected text.' : 'Use Ctrl+C or ⌘C to copy the selected text.'}</span>
      <textarea
        ref={field}
        readOnly
        value={text}
        rows={caption ? 5 : 3}
        onClick={(event) => event.currentTarget.select()}
      />
    </label>
  )
}
