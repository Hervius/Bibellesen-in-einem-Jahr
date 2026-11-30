import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))

    // Wichtig: hier nur State setzen, keine weiteren Supabase-Aufrufe
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Magic-Link per E-Mail. Gibt eine Fehlermeldung zurück oder null bei Erfolg.
  const signIn = async (email: string): Promise<string | null> => {
    if (!supabase) return 'Supabase ist nicht konfiguriert.'
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin }
    })
    return error ? error.message : null
  }

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut()
  }

  return { user, enabled: supabase !== null, signIn, signOut }
}
