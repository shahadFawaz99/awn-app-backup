const express = require('express');
const router = express.Router();
console.log('Loading specialists auth router...');
const { createClient } = require('@supabase/supabase-js');

// Create a fresh supabase client for auth operations
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Optional: Admin client for provisioning users (requires service role key)
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const supabaseAdmin = serviceKey ? createClient(process.env.SUPABASE_URL, serviceKey) : null;

// Middleware: authenticate specialist via Supabase access token
async function authenticateSpecialist(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : null;
    if (!token) return res.status(401).json({ success: false, error: 'Access token required' });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }
    req.specialistUser = data.user;
    next();
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

// POST /api/auth/specialists/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    // Log the login attempt (avoid logging passwords)
    console.log('Specialist login attempt for email:', String(email).toLowerCase());
    // Log the request origin (helps diagnose CORS/origin issues from browser)
    console.log('  Request Origin:', req.headers.origin || '(no origin)');

    // Sign in against Supabase Auth (specialists should be created in Auth)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(email).toLowerCase(),
      password: String(password)
    });

    if (error) {
      console.error('Supabase signIn error for', String(email).toLowerCase(), ':', error);
      // Include Supabase error message when available for debugging
      return res.status(401).json({ success: false, error: error.message || 'Invalid credentials' });
    }

    // Debug: log returned session/user shape (don't log tokens in production)
    if (!data?.session || !data?.session?.access_token) {
      console.warn('No session returned from Supabase signIn for', String(email).toLowerCase(), 'data=', JSON.stringify(data));
    }

    const session = data?.session || null;
    const user = data?.user || null;

    if (!session || !session.access_token) {
      return res.status(500).json({ success: false, error: 'No session returned from auth' });
    }

    // Optionally, you can fetch a therapist profile by auth user id
    // const { data: profile } = await supabase
    //   .from('therapists')
    //   .select('*')
    //   .eq('auth_user_id', user.id)
    //   .maybeSingle();

    return res.json({
      success: true,
      token: session.access_token,
      user: {
        id: user.id,
        email: user.email,
        role: 'specialist'
      }
      // , profile
    });
  } catch (e) {
    console.error('Specialist login error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/auth/specialists/signup
// Body: { email: string, password: string, locale?: 'ar'|'en', redirectTo?: string }
router.post('/signup', async (req, res) => {
  try {
    const { email, password, locale, redirectTo } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
    const loc = (locale === 'ar' || locale === 'en') ? locale : 'ar';
    const fallbackPath = `/${loc}/therapist-login`;
    const emailRedirectTo = String(redirectTo || `${frontendBase.replace(/\/$/, '')}${fallbackPath}`);

    const { data, error } = await supabase.auth.signUp({
      email: String(email).toLowerCase(),
      password: String(password),
      options: { emailRedirectTo }
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message || 'Signup failed' });
    }

    // If email confirmation is required, session may be null.
    return res.json({
      success: true,
      requiresEmailConfirm: !data.session,
      user: data.user || null
    });
  } catch (e) {
    console.error('Specialist signup error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/auth/specialists/provision (ADMIN)
// Headers: x-admin-token: <ADMIN_PROVISION_TOKEN> (if set in env)
// Body: { slug?: string, therapistId?: string, email?: string, password: string }
router.post('/provision', async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({ success: false, error: 'Service role key missing. Set SUPABASE_SERVICE_ROLE_KEY in .env' });
    }

    const requiredToken = process.env.ADMIN_PROVISION_TOKEN || '';
    if (requiredToken) {
      const provided = req.headers['x-admin-token'];
      if (!provided || String(provided) !== String(requiredToken)) {
        return res.status(403).json({ success: false, error: 'Forbidden' });
      }
    }

    const { slug, therapistId, email, password } = req.body || {};
    if (!password) return res.status(400).json({ success: false, error: 'password required' });
    if (!slug && !therapistId && !email) return res.status(400).json({ success: false, error: 'Provide slug or therapistId or email' });

    // Resolve therapist row if slug/therapistId provided
    let therapist = null;
    if (therapistId) {
      const q = await supabase.from('therapists').select('*').eq('id', therapistId).maybeSingle();
      if (q.error) return res.status(500).json({ success: false, error: q.error.message });
      therapist = q.data;
    } else if (slug) {
      const q = await supabase.from('therapists').select('*').or(`slug.eq.${slug},id.eq.${slug}`).maybeSingle();
      if (q.error) return res.status(500).json({ success: false, error: q.error.message });
      therapist = q.data;
    }

    // Build an email if not provided
    const finalEmail = (email || (therapist && therapist.slug ? `${therapist.slug}@awn.local` : null));
    if (!finalEmail) return res.status(400).json({ success: false, error: 'email could not be determined; pass email explicitly' });

    // Create or get user via admin API (confirmed immediately)
    let user = null;
    try {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: String(finalEmail).toLowerCase(),
        password: String(password),
        email_confirm: true
      });
      if (error) throw error;
      user = data?.user || null;
    } catch (e) {
      // If user exists, try to fetch it and update password
      try {
        const got = await supabaseAdmin.auth.admin.listUsers();
        const existing = got.data?.users?.find(u => (u.email || '').toLowerCase() === String(finalEmail).toLowerCase());
        if (!existing) throw e;
        await supabaseAdmin.auth.admin.updateUserById(existing.id, { password: String(password) });
        user = existing;
      } catch (e2) {
        return res.status(400).json({ success: false, error: e2.message || 'Failed to provision user' });
      }
    }

    // Attempt to link therapist.auth_user_id if such a column exists
    if (therapist && user?.id) {
      try {
        const up = await supabase.from('therapists').update({ auth_user_id: user.id }).eq('id', therapist.id).select('*').maybeSingle();
        // ignore schema errors silently
      } catch (linkErr) {}
    }

    return res.json({ success: true, email: finalEmail, userId: user?.id || null });
  } catch (e) {
    console.error('Specialist provision error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/auth/specialists/provision-bulk (ADMIN)
// Headers: x-admin-token: <ADMIN_PROVISION_TOKEN>
// Body: { items: Array<{ slug?: string, therapistId?: string, email?: string, password: string }> }
router.post('/provision-bulk', async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({ success: false, error: 'Service role key missing. Set SUPABASE_SERVICE_ROLE_KEY in .env' });
    }

    const requiredToken = process.env.ADMIN_PROVISION_TOKEN || '';
    if (requiredToken) {
      const provided = req.headers['x-admin-token'];
      if (!provided || String(provided) !== String(requiredToken)) {
        return res.status(403).json({ success: false, error: 'Forbidden' });
      }
    }

    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ success: false, error: 'items array required' });

    const results = [];

    for (const it of items) {
      try {
        const { slug, therapistId, email, password } = it || {};
        if (!password) throw new Error('password required');

        // Resolve therapist row if provided
        let therapist = null;
        if (therapistId) {
          const q = await supabase.from('therapists').select('*').eq('id', therapistId).maybeSingle();
          if (q.error) throw new Error(q.error.message);
          therapist = q.data;
        } else if (slug) {
          const q = await supabase.from('therapists').select('*').or(`slug.eq.${slug},id.eq.${slug}`).maybeSingle();
          if (q.error) throw new Error(q.error.message);
          therapist = q.data;
        }

        const finalEmail = (email || (therapist && therapist.slug ? `${therapist.slug}@awn.local` : null));
        if (!finalEmail) throw new Error('email could not be determined; pass email explicitly');

        let user = null;
        try {
          const { data, error } = await supabaseAdmin.auth.admin.createUser({
            email: String(finalEmail).toLowerCase(),
            password: String(password),
            email_confirm: true
          });
          if (error) throw error;
          user = data?.user || null;
        } catch (e) {
          const got = await supabaseAdmin.auth.admin.listUsers();
          const existing = got.data?.users?.find(u => (u.email || '').toLowerCase() === String(finalEmail).toLowerCase());
          if (!existing) throw e;
          await supabaseAdmin.auth.admin.updateUserById(existing.id, { password: String(password) });
          user = existing;
        }

        if (therapist && user?.id) {
          try { await supabase.from('therapists').update({ auth_user_id: user.id }).eq('id', therapist.id); } catch (_) {}
        }

        results.push({ slug: therapist?.slug || slug || null, email: finalEmail, userId: user?.id || null, success: true });
      } catch (e) {
        results.push({ error: e?.message || String(e), success: false, ...it });
      }
    }

    return res.json({ success: true, count: results.length, results });
  } catch (e) {
    console.error('Specialist provision-bulk error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/auth/specialists/me - return current auth user and linked therapist (if any)
router.get('/me', authenticateSpecialist, async (req, res) => {
  try {
    const user = req.specialistUser;
    let therapist = null;
    try {
      const q = await supabase
        .from('therapists')
        .select('*')
        .eq('auth_user_id', user.id)
        .maybeSingle();
      therapist = q.data || null;
    } catch (_) {}

    return res.json({ success: true, user: { id: user.id, email: user.email }, therapist });
  } catch (e) {
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/auth/specialists/forgot-password
// Body: { email: string, locale?: 'ar'|'en', redirectTo?: string }
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, locale, redirectTo } = req.body || {};
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    // Determine redirect target for the recovery link
    // Prefer explicit redirectTo in body, else FRONTEND_URL env, else localhost:3000
    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
    // Use a real route we have today (login). In a later step, you can
    // implement a dedicated reset page to handle setting new password.
    const loc = (locale === 'ar' || locale === 'en') ? locale : 'ar';
    const fallbackPath = `/${loc}/therapist/reset-password`;
    const finalRedirect = String(redirectTo || `${frontendBase.replace(/\/$/, '')}${fallbackPath}`);

    const { error } = await supabase.auth.resetPasswordForEmail(String(email).toLowerCase(), {
      redirectTo: finalRedirect
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to send reset email' });
    }

    return res.json({ success: true, message: 'Reset email sent if the email exists' });
  } catch (e) {
    console.error('Specialist forgot-password error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;

// Temporary debug endpoint to inspect what the browser sends for login
// POST /api/auth/specialists/debug-echo
router.post('/debug-echo', (req, res) => {
  try {
    const headers = req.headers || {};
    const body = Object.assign({}, req.body || {});
    if (body.password) body.password = '<<REDACTED>>';
    console.log('DEBUG-ECHO headers:', {
      origin: headers.origin || null,
      'content-type': headers['content-type'] || null,
      'user-agent': headers['user-agent'] || null
    });
    console.log('DEBUG-ECHO body:', body);
    return res.json({ success: true, headers: { origin: headers.origin || null, 'content-type': headers['content-type'] || null }, body });
  } catch (e) {
    console.error('debug-echo error:', e);
    return res.status(500).json({ success: false, error: 'server error' });
  }
});
