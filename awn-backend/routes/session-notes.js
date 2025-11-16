const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');
const { authenticateToken } = require('../utils/jwt');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Middleware: authenticate specialist via Supabase access token
async function authenticateSpecialist(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
    if (!token) return res.status(401).json({ success: false, error: 'Access token required' });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    req.specialistUser = data.user;
    next();
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

// POST /api/session-notes/therapist - create a session note for a patient (therapist only)
router.post('/therapist', authenticateSpecialist, async (req, res) => {
  try {
    const user = req.specialistUser;
    const { patient_id, appointment_id, note } = req.body;
    if (!patient_id || !note) return res.status(400).json({ success: false, error: 'patient_id and note are required' });

    // find therapist row
    const { data: therapist, error: thErr } = await supabase
      .from('therapists')
      .select('id, name_ar, name_en')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (thErr) return res.status(500).json({ success: false, error: thErr.message });
    if (!therapist) return res.status(404).json({ success: false, error: 'Therapist profile not found' });

    // fetch patient row
    const { data: patientRow, error: pErr } = await supabase
      .from('patients')
      .select('id, first_name, last_name, medical_notes')
      .eq('id', patient_id)
      .maybeSingle();

    if (pErr) return res.status(500).json({ success: false, error: pErr.message });
    if (!patientRow) return res.status(404).json({ success: false, error: 'Patient not found' });

    // parse existing medical_notes JSON fallback field
    let notesObj = {};
    if (patientRow.medical_notes) {
      try { notesObj = typeof patientRow.medical_notes === 'string' ? JSON.parse(patientRow.medical_notes) : patientRow.medical_notes; } catch (e) { notesObj = {}; }
    }

    if (!Array.isArray(notesObj.session_notes)) notesObj.session_notes = [];

    const newNote = {
      id: `sn_${Date.now()}`,
      therapist_id: therapist.id,
      therapist_name: therapist.name_ar || therapist.name_en || null,
      appointment_id: appointment_id || null,
      note: String(note),
      created_at: new Date().toISOString()
    };

    notesObj.session_notes.push(newNote);

    const { error: upErr } = await supabase
      .from('patients')
      .update({ medical_notes: JSON.stringify(notesObj) })
      .eq('id', patientRow.id);

    if (upErr) return res.status(500).json({ success: false, error: upErr.message });

    return res.status(201).json({ success: true, data: newNote, message: 'Note saved' });
  } catch (e) {
    console.error('session-notes POST error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/session-notes/patient - get session notes for authenticated patient
router.get('/patient', authenticateToken, async (req, res) => {
  try {
    const patientId = req.user.id;
    const { data: patientRow, error } = await supabase
      .from('patients')
      .select('medical_notes')
      .eq('id', patientId)
      .maybeSingle();

    if (error) return res.status(500).json({ success: false, error: error.message });
    if (!patientRow) return res.status(404).json({ success: false, error: 'Patient not found' });

    let notesObj = {};
    if (patientRow.medical_notes) {
      try { notesObj = typeof patientRow.medical_notes === 'string' ? JSON.parse(patientRow.medical_notes) : patientRow.medical_notes; } catch (e) { notesObj = {}; }
    }

    const items = Array.isArray(notesObj.session_notes) ? notesObj.session_notes : [];
    return res.json({ success: true, data: items, count: items.length });
  } catch (e) {
    console.error('session-notes GET error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/session-notes/patient/:id - get session notes for a specific patient (therapist access)
router.get('/patient/:id', authenticateSpecialist, async (req, res) => {
  try {
    const patientId = req.params.id;
    const { data: patientRow, error } = await supabase
      .from('patients')
      .select('medical_notes')
      .eq('id', patientId)
      .maybeSingle();

    if (error) return res.status(500).json({ success: false, error: error.message });
    if (!patientRow) return res.status(404).json({ success: false, error: 'Patient not found' });

    let notesObj = {};
    if (patientRow.medical_notes) {
      try { notesObj = typeof patientRow.medical_notes === 'string' ? JSON.parse(patientRow.medical_notes) : patientRow.medical_notes; } catch (e) { notesObj = {}; }
    }

    const items = Array.isArray(notesObj.session_notes) ? notesObj.session_notes : [];
    return res.json({ success: true, data: items, count: items.length });
  } catch (e) {
    console.error('session-notes GET by id error:', e);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
