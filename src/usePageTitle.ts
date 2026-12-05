import { useEffect } from 'react'

/** Sets the browser tab title to "<page> · FlowBoard" while the page is shown. */
export function usePageTitle(page: string | null | undefined) {
  useEffect(() => {
    document.title = page ? `${page} · FlowBoard` : 'FlowBoard'
  }, [page])
}
