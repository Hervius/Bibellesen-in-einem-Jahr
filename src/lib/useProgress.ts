import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'

const LS_KEY = 'bibelplan-progress-v1'
type LocalStore = Record<string, number[]>

const readLocal = (): LocalStore => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '{}') as LocalStore
  } catch {
    return {}
  }
}

const writeLocal = (store: LocalStore) => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(store))
  } catch {
    // Speicher voll oder gesperrt: ignorieren
  }
}

// Fortschritt pro Jahr: Menge der gelesenen Lesetage (1..314).
// Angemeldet -> Supabase. Nicht angemeldet -> localStorage auf diesem Gerät.
export function useProgress(year: number, user: User | null) {
  const [done, setDone] = useState<Set<number>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const userId = user?.id ?? null

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setError(null)

      if (!supabase || !userId) {
        setDone(new Set(readLocal()[String(year)] ?? []))
        return
      }

      // Lokal gesetzte Häkchen einmalig in das Konto übernehmen
      const local = readLocal()
      const entries = Object.entries(local).flatMap(([y, days]) =>
        days.map((day) => ({ user_id: userId, year: Number(y), day }))
      )
      if (entries.length > 0) {
        const { error: upErr } = await supabase
          .from('reading_progress')
          .upsert(entries, { onConflict: 'user_id,year,day', ignoreDuplicates: true })
        if (upErr) setError(upErr.message)
        else writeLocal({})
      }

      const { data, error: selErr } = await supabase.from('reading_progress').select('day').eq('year', year)
      if (cancelled) return
      if (selErr) {
        setError(selErr.message)
        return
      }
      setDone(new Set((data ?? []).map((r: { day: number }) => r.day)))
    }

    load()
    return () => {
      cancelled = true
    }
  }, [year, userId])

  const toggle = async (day: number) => {
    const wasDone = done.has(day)

    // Sofort anzeigen (optimistisch)
    const apply = (set: Set<number>, add: boolean) => {
      const next = new Set(set)
      if (add) next.add(day)
      else next.delete(day)
      return next
    }
    setDone((prev) => apply(prev, !wasDone))

    if (!supabase || !userId) {
      const store = readLocal()
      store[String(year)] = [...apply(new Set(store[String(year)] ?? []), !wasDone)]
      writeLocal(store)
      return
    }

    const { error: dbErr } = wasDone
      ? await supabase.from('reading_progress').delete().eq('user_id', userId).eq('year', year).eq('day', day)
      : await supabase
          .from('reading_progress')
          .upsert({ user_id: userId, year, day }, { onConflict: 'user_id,year,day', ignoreDuplicates: true })

    if (dbErr) {
      setDone((prev) => apply(prev, wasDone)) // zurückdrehen
      setError(dbErr.message)
    } else {
      setError(null)
    }
  }

  return { done, toggle, error }
}
