const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

// Supabase client (anon for DB + auth for token validation)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Middleware: authenticate specialist via Supabase access token
async function authenticateSpecialist(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : null;
    console.log('[therapist-appointments] authHeader present:', Boolean(authHeader));
    console.log('[therapist-appointments] token length:', token ? token.length : 0);
    if (!token) return res.status(401).json({ success: false, error: 'Access token required' });

    const { data, error } = await supabase.auth.getUser(token);
    console.log('[therapist-appointments] supabase.auth.getUser result:', { error: error ? (error.message || error) : null, userId: data?.user?.id });
    if (error || !data?.user) {
      return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }
    req.specialistUser = data.user;
    next();
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

// GET /api/therapist/appointments - appointments for the authenticated therapist
router.get('/appointments', authenticateSpecialist, async (req, res) => {
  try {
    const user = req.specialistUser;
    console.log('[therapist-appointments] request by user id:', user?.id);

    // Find therapist row linked to this auth user
    const { data: therapist, error: thErr } = await supabase
      .from('therapists')
      .select('id, name_ar, name_en')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (thErr) {
      console.log('[therapist-appointments] therapist lookup error:', thErr);
      return res.status(500).json({ success: false, error: thErr.message });
    }
    if (!therapist) {
      console.log('[therapist-appointments] no therapist row for user id:', user.id);
      return res.status(404).json({ success: false, error: 'Therapist profile not found for this user' });
    }

    // Query structured appointments and request-based bookings
    const aQuery = supabase
      .from('appointments')
      .select('id, patient_id, therapist_id, date, time, kind, status, meet_link, created_at, patients:patient_id(first_name,last_name)')
      .eq('therapist_id', therapist.id)
      .order('date', { ascending: true })
      .order('time', { ascending: true });

    const bQuery = supabase
      .from('bookings')
      .select('id, therapist_id, user_name, user_email, booking_date, booking_time, session_type, status, meet_link, created_at')
      .eq('therapist_id', therapist.id)
      .order('booking_date', { ascending: true })
      .order('booking_time', { ascending: true });

    const [aRes, bRes] = await Promise.all([aQuery, bQuery]);

    const aData = aRes?.data || [];
    const aError = aRes?.error || null;
    const bData = bRes?.data || [];
    const bError = bRes?.error || null;

    if (aError) console.warn('[therapist-appointments] appointments error:', aError.message || aError);
    if (bError) console.warn('[therapist-appointments] bookings error:', bError.message || bError);

    const apptsFromAppointments = (!aError && Array.isArray(aData)) ? aData.map(r => ({
      id: r.id,
      source: 'appointments',
      patientId: r.patient_id || null,
      patientName: r.patients ? `${r.patients.first_name || ''} ${r.patients.last_name || ''}`.trim() : null,
      date: r.date,
      time: r.time,
      kind: r.kind,
      status: r.status,
      meetLink: r.meet_link || null,
      created_at: r.created_at
    })) : [];

    const apptsFromBookings = (!bError && Array.isArray(bData)) ? bData.map(r => ({
      id: r.id,
      source: 'bookings',
      patientId: null,
      patientName: r.user_name || r.user_email || null,
      date: r.booking_date,
      time: r.booking_time,
      kind: r.session_type,
      status: r.status,
      meetLink: r.meet_link || null,
      created_at: r.created_at
    })) : [];

    const items = [...apptsFromAppointments, ...apptsFromBookings];
    items.sort((x, y) => {
      const dx = new Date((x.date || '') + 'T' + (x.time || '00:00')).getTime();
      const dy = new Date((y.date || '') + 'T' + (y.time || '00:00')).getTime();
      return dx - dy;
    });

    return res.json({ success: true, data: items, count: items.length });
  } catch (e) {
    console.error('therapist-appointments error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
