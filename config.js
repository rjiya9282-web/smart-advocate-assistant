/**
 * Smart Advocate Assistant - Configuration
 *
 * Shared Online Persistence & Auth (Supabase):
 * - Set your Supabase Project URL and public Anon Key below.
 * - SECURITY NOTE: Use ONLY the public `anon` key in browser code.
 *   Never place a `service_role` key in this file or any frontend file.
 * - Expected tables & RLS are documented in Step 1 setup instructions:
 *   - public.cases (protected by RLS: auth.uid() = user_id)
 */
const APP_CONFIG = {
  supabaseUrl: 'https://pvosjnvfrheoiunuscwf.supabase.co',
  // e.g., 'https://xyzcompany.supabase.co'
  supabaseAnonKey: 'sb_publishable_cBgV4GiPN10vF8S51AjdOg_R3fG6TBl', // Public anon key ONLY (never service_role)
  demoAccount: {
    email: 'demo@smartadvocate.app',
    password: 'Demo@2026'
  }
};

if (typeof window !== 'undefined') {
  window.APP_CONFIG = APP_CONFIG;
}
