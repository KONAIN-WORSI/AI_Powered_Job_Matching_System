import { useCallback, useEffect, useState } from 'react'
import { listMatches } from '../api/matches'
import type { Match } from '../types/match'

export function useMatches(enabled = true) {
  const [matches, setMatches] = useState<Match[]>([])
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [requestNumber, setRequestNumber] = useState(0)

  useEffect(() => {
    if (!enabled) return

    let active = true

    listMatches().then((results) => {
      if (active) setMatches(results)
    }).catch((value: unknown) => {
      if (active) {
        console.error('Unable to load job matches', value instanceof Error ? value.message : 'Unknown request error')
        setMatches([])
        setError(value instanceof Error ? value : new Error('Unable to load job matches'))
      }
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
    }
  }, [enabled, requestNumber])

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    setRequestNumber((current) => current + 1)
  }, [])

  return { matches, error, loading, refetch }
}
