import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useQueryLookup(paramKey, fetcher, emptyMessage) {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryValue = (searchParams.get(paramKey) || '').trim()

  const [inputValue, setInputValue] = useState(queryValue)
  const [loading, setLoading] = useState(() => Boolean(queryValue))
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!queryValue) return undefined
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const data = await fetcher(queryValue, controller.signal)
        if (!active) return
        setResult(data)
        setError('')
      } catch (err) {
        if (err?.name === 'AbortError' || !active) return
        setResult(null)
        setError(err.message || 'Không thể tra cứu dữ liệu.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
      controller.abort()
    }
  }, [queryValue, fetcher])

  function submitLookup(event) {
    event.preventDefault()
    const trimmed = inputValue.trim()
    setSuccessMsg('')
    if (!trimmed) {
      setError(emptyMessage)
      setResult(null)
      setLoading(false)
      return
    }
    setError('')
    setLoading(true)
    setSearchParams({ [paramKey]: trimmed })
  }

  return {
    inputValue,
    setInputValue,
    loading,
    error,
    successMsg,
    setSuccessMsg,
    result,
    setResult,
    submitLookup,
  }
}
