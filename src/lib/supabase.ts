import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Ohne Konfiguration bleibt die App voll nutzbar, der Fortschritt wird dann nur lokal gespeichert.
export const supabase = url && key ? createClient(url, key) : null
