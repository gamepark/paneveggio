import { css } from '@emotion/react'
import { ReactNode, useLayoutEffect, useRef } from 'react'

/** The smallest size of the text, for the longest headers (a button for each musician…). */
const minFit = 0.4

/**
 * The text of the header always fits in its bar, on 2 lines if needed: the framework cuts what is too long, and a button cut
 * at the end of the text blocks the player (Game Park review, 04/12/2026). The size is set in `--header-fit`, that the theme
 * applies to the text.
 */
export const FittedHeader = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const title = ref.current?.querySelector('h1')
    const bar = title?.parentElement
    if (!title || !bar) return
    const fit = () => {
      let size = 1
      const overflows = () => {
        title.style.setProperty('--header-fit', size.toFixed(2))
        return title.scrollHeight > bar.clientHeight || title.scrollWidth > title.clientWidth
      }
      while (overflows() && size > minFit) size -= 0.05
    }
    fit()
    // The style set on the title is an attribute: it does not trigger the observer again
    const content = new MutationObserver(fit)
    content.observe(title, { childList: true, subtree: true, characterData: true })
    const resize = new ResizeObserver(fit)
    resize.observe(bar)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      content.disconnect()
      resize.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [])
  return (
    <div ref={ref} css={contents}>
      {children}
    </div>
  )
}

const contents = css`
  display: contents;
`
