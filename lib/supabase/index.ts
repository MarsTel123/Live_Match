// Re-export all Supabase utilities
export { createClient, getSupabaseClient } from './client'
export { createServerSupabaseClient, createAdminSupabaseClient } from './server'
export { updateSession } from './middleware'
export { getAuthSupabaseClient, getAuthUserByEmail, getAuthUserById, createAuthUser } from './auth-db'
