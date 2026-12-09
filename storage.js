/**
 * Smart Advocate Assistant - Storage & Auth Layer (Step 1)
 *
 * Uses Supabase Auth (real sign-in, no localStorage auth/session fallback)
 * and Row Level Security (RLS) scoped shared storage on `public.cases`.
 *
 * Public API (`window.caseStore`):
 * - init()
 * - getStorageMode()
 * - getSession()
 * - onAuthStateChange(callback)
 * - signIn(email, password)
 * - signOut()
 * - isDemoUser()
 * - getCases()
 * - addCase(caseData)
 * - updateCase(id, updates)
 * - deleteCase(id)
 * - clearAll()
 * - restoreSampleData()
 * - seedSampleData()
 */

(function (window) {
  'use strict';

  function generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'case_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  }

  function getLocalDateISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function normalizeCase(raw) {
    if (!raw) return null;
    return {
      id: raw.id || generateId(),
      userId: raw.userId || raw.user_id || null,
      caseNumber: raw.caseNumber || raw.case_number || 'N/A',
      clientName: raw.clientName || raw.client_name || 'Unnamed Client',
      courtroom: raw.courtroom || 'Unassigned',
      hearingDate: raw.hearingDate || raw.hearing_date || getLocalDateISO(0),
      stage: raw.stage || 'General',
      notes: raw.notes || '',
      isSample: Boolean(raw.isSample !== undefined ? raw.isSample : raw.is_sample),
      createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
      updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString()
    };
  }

  function toSupabaseRecord(c, userId) {
    return {
      id: c.id,
      user_id: userId || c.userId,
      case_number: c.caseNumber,
      client_name: c.clientName,
      courtroom: c.courtroom,
      hearing_date: c.hearingDate,
      stage: c.stage,
      notes: c.notes || '',
      is_sample: Boolean(c.isSample),
      created_at: c.createdAt,
      updated_at: c.updatedAt
    };
  }

  class StorageAdapter {
    constructor() {
      this.mode = 'unconfigured';
      this.isConfigured = false;
      this.isInitialized = false;
      this.supabaseClient = null;
      this.currentUser = null;
    }

    isSupabaseConfigured() {
      const config = window.APP_CONFIG || {};
      const url = typeof config.supabaseUrl === 'string' ? config.supabaseUrl.trim() : '';
      const key = typeof config.supabaseAnonKey === 'string' ? config.supabaseAnonKey.trim() : '';

      return Boolean(
        url &&
        key &&
        !url.includes('YOUR_') &&
        !key.includes('YOUR_') &&
        url.startsWith('http') &&
        window.supabase
      );
    }

    async init() {
      if (!this.isSupabaseConfigured()) {
        this.isConfigured = false;
        this.mode = 'unconfigured';
        this.supabaseClient = null;
        this.currentUser = null;
        this.isInitialized = true;
        return this.getStorageMode();
      }

      const config = window.APP_CONFIG;
      this.supabaseClient = window.supabase.createClient(
        config.supabaseUrl.trim(),
        config.supabaseAnonKey.trim()
      );
      this.isConfigured = true;
      this.mode = 'supabase';

      const { data, error } = await this.supabaseClient.auth.getSession();
      if (error) {
        console.warn('[Storage] Session lookup failed:', error.message);
        this.currentUser = null;
      } else {
        this.currentUser = (data && data.session && data.session.user) || null;
      }

      this.isInitialized = true;
      return this.getStorageMode();
    }

    getStorageMode() {
      return {
        mode: this.mode,
        configured: this.isConfigured,
        isSupabase: this.mode === 'supabase',
        initialized: this.isInitialized,
        user: this.currentUser
      };
    }

    _requireConfigured() {
      if (!this.isConfigured || !this.supabaseClient) {
        throw new Error('Supabase is not configured. Set supabaseUrl and public supabaseAnonKey in config.js.');
      }
    }

    _requireAuth() {
      this._requireConfigured();
      if (!this.currentUser || !this.currentUser.id) {
        throw new Error('Authentication required. Please sign in.');
      }
    }

    async getSession() {
      if (!this.isInitialized) await this.init();
      if (!this.isConfigured || !this.supabaseClient) {
        return { session: null, user: null };
      }
      const { data, error } = await this.supabaseClient.auth.getSession();
      if (error) throw error;
      const session = (data && data.session) || null;
      this.currentUser = (session && session.user) || null;
      return { session, user: this.currentUser };
    }

    onAuthStateChange(callback) {
      if (!this.isConfigured || !this.supabaseClient || typeof callback !== 'function') {
        return null;
      }
      return this.supabaseClient.auth.onAuthStateChange((event, session) => {
        this.currentUser = (session && session.user) || null;
        callback(event, session);
      });
    }

    async signIn(email, password) {
      if (!this.isInitialized) await this.init();
      this._requireConfigured();

      const { data, error } = await this.supabaseClient.auth.signInWithPassword({
        email: String(email || '').trim(),
        password: String(password || '')
      });

      if (error) {
        throw new Error(error.message || 'Sign in failed.');
      }

      this.currentUser = (data && data.user) || (data && data.session && data.session.user) || null;
      return data;
    }

    async signOut() {
      if (!this.isInitialized) await this.init();
      this._requireConfigured();

      const { error } = await this.supabaseClient.auth.signOut();
      this.currentUser = null;
      if (error) {
        throw new Error(error.message || 'Sign out failed.');
      }
      return true;
    }

    isDemoUser() {
      const demoEmail = window.APP_CONFIG &&
        window.APP_CONFIG.demoAccount &&
        window.APP_CONFIG.demoAccount.email;
      if (!this.currentUser || !this.currentUser.email || !demoEmail) {
        return false;
      }
      return this.currentUser.email.toLowerCase() === demoEmail.toLowerCase();
    }

    async getCases() {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const { data, error } = await this.supabaseClient
        .from('cases')
        .select('*')
        .eq('user_id', this.currentUser.id)
        .order('hearing_date', { ascending: true });

      if (error) {
        throw new Error(error.message || 'Failed to load cases from Supabase.');
      }

      return (data || []).map(normalizeCase);
    }

    async addCase(caseData) {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const nowIso = new Date().toISOString();
      const newCase = normalizeCase({
        ...caseData,
        id: caseData.id || generateId(),
        userId: this.currentUser.id,
        createdAt: nowIso,
        updatedAt: nowIso
      });

      const { data, error } = await this.supabaseClient
        .from('cases')
        .insert([toSupabaseRecord(newCase, this.currentUser.id)])
        .select()
        .single();

      if (error) {
        throw new Error(error.message || 'Failed to save case.');
      }

      return normalizeCase(data || newCase);
    }

    async updateCase(id, updates) {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const patch = {
        updated_at: new Date().toISOString()
      };
      if (updates.caseNumber !== undefined) patch.case_number = updates.caseNumber;
      if (updates.clientName !== undefined) patch.client_name = updates.clientName;
      if (updates.courtroom !== undefined) patch.courtroom = updates.courtroom;
      if (updates.hearingDate !== undefined) patch.hearing_date = updates.hearingDate;
      if (updates.stage !== undefined) patch.stage = updates.stage;
      if (updates.notes !== undefined) patch.notes = updates.notes;

      const { data, error } = await this.supabaseClient
        .from('cases')
        .update(patch)
        .eq('id', id)
        .eq('user_id', this.currentUser.id)
        .select()
        .single();

      if (error) {
        throw new Error(error.message || 'Failed to update case.');
      }

      return normalizeCase(data);
    }

    async deleteCase(id) {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const { error } = await this.supabaseClient
        .from('cases')
        .delete()
        .eq('id', id)
        .eq('user_id', this.currentUser.id);

      if (error) {
        throw new Error(error.message || 'Failed to delete case.');
      }

      return true;
    }

    async clearAll() {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      if (this.isDemoUser()) {
        throw new Error('Clearing all storage is disabled for the shared demo account.');
      }

      const { error } = await this.supabaseClient
        .from('cases')
        .delete()
        .eq('user_id', this.currentUser.id);

      if (error) {
        throw new Error(error.message || 'Failed to clear cases.');
      }

      return true;
    }

    async restoreSampleData() {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const today = getLocalDateISO(0);
      const tomorrow = getLocalDateISO(1);
      const nowIso = new Date().toISOString();
      const uid = this.currentUser.id;

      const samples = [
        {
          id: `${uid}-sample-1`,
          caseNumber: 'CC/1042/2024',
          clientName: 'Rajesh Sharma',
          courtroom: 'Court Hall 4',
          hearingDate: today,
          stage: 'Arguments',
          notes: 'Arguments concluded on interim bail. Order reserved for 4:00 PM.',
          isSample: true,
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: `${uid}-sample-2`,
          caseNumber: 'OS/512/2023',
          clientName: 'Priya Mehra',
          courtroom: 'Court Hall 12',
          hearingDate: today,
          stage: 'Cross Examination',
          notes: 'PW-1 examined and discharged. Adjourned for PW-2.',
          isSample: true,
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: `${uid}-sample-3`,
          caseNumber: 'ARB/88/2024',
          clientName: 'Apex Logistics Ltd.',
          courtroom: 'Arbitration Room B',
          hearingDate: tomorrow,
          stage: 'Framing of Issues',
          notes: 'Draft issues submitted to sole arbitrator.',
          isSample: true,
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ];

      const records = samples.map((s) => toSupabaseRecord(s, uid));

      const { error } = await this.supabaseClient
        .from('cases')
        .upsert(records, { onConflict: 'id' });

      if (error) {
        throw new Error(error.message || 'Failed to restore sample cases.');
      }

      return this.getCases();
    }

    async seedSampleData() {
      return this.restoreSampleData();
    }

    async recordTrafficEvent(eventType) {
      const allowed = ['app_visit', 'case_added', 'note_saved', 'client_update_copied'];
      if (!allowed.includes(eventType)) {
        return false;
      }

      try {
        if (!this.isInitialized) await this.init();
        if (!this.isConfigured || !this.supabaseClient || !this.currentUser) {
          return false;
        }

        const { error } = await this.supabaseClient.rpc('increment_traffic_event', {
          p_event_type: eventType
        });

        if (error) {
          console.warn(`[Traffic] Failed to record "${eventType}":`, error.message);
          return false;
        }
        return true;
      } catch (err) {
        console.warn(`[Traffic] Error recording "${eventType}":`, err);
        return false;
      }
    }

    async getTrafficStats(days = 7) {
      if (!this.isInitialized) await this.init();
      this._requireAuth();

      const { data, error } = await this.supabaseClient
        .from('traffic_daily_counts')
        .select('event_date, event_type, total')
        .order('event_date', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load traffic statistics.');
      }

      const totals = {
        app_visit: 0,
        case_added: 0,
        note_saved: 0,
        client_update_copied: 0
      };

      const dailyMap = {};
      (data || []).forEach((row) => {
        const type = row.event_type;
        const count = Number(row.total) || 0;
        const dateKey = row.event_date;

        if (Object.prototype.hasOwnProperty.call(totals, type)) {
          totals[type] += count;
        }

        if (dateKey) {
          if (!dailyMap[dateKey]) {
            dailyMap[dateKey] = {
              date: dateKey,
              app_visit: 0,
              case_added: 0,
              note_saved: 0,
              client_update_copied: 0
            };
          }
          if (Object.prototype.hasOwnProperty.call(dailyMap[dateKey], type)) {
            dailyMap[dateKey][type] += count;
          }
        }
      });

      const daily = Object.keys(dailyMap)
        .sort((a, b) => b.localeCompare(a))
        .slice(0, days)
        .map((dateKey) => dailyMap[dateKey]);

      return { totals, daily };
    }
  }

  window.caseStore = new StorageAdapter();
})(window);
