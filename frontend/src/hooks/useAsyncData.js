import { useCallback, useEffect, useState } from 'react'

export function useAsyncData(fetcher, initialData = null) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const reload = useCallback(() => {
    setLoading(true)
    setReloadTick((t) => t + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function run() {
      try {
        const result = await fetcher(controller.signal)
        if (!active) return
        setData(result)
        setError('')
      } catch (err) {
        if (err?.name === 'AbortError' || !active) return
        setError(err.message || 'Không thể tải dữ liệu.')
      } finally {
        if (active) setLoading(false)
      }
    }

    run()
    return () => {
      active = false
      controller.abort()
    }
  }, [fetcher, reloadTick])

  return { data, setData, loading, error, setError, reload }
}
