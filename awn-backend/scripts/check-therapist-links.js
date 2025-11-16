#!/usr/bin/env node
// Quick diagnostic: lists therapists with slug + auth_user_id linked state
// Usage: node scripts/check-therapist-links.js
// Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function run() {
  const url = process.env.SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!url || !service) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  const admin = createClient(url, service);
  const { data, error } = await admin.from('therapists').select('id, slug, name_ar, name_en, auth_user_id').order('slug');
  if (error) {
    console.error('Failed to query therapists:', error.message);
    process.exit(1);
  }
  console.log('\nTherapist link status:');
  for (const t of data) {
    console.log(`- ${t.slug || t.id}: auth_user_id=${t.auth_user_id ? 'LINKED' : 'MISSING'} | ar='${t.name_ar || ''}' | en='${t.name_en || ''}'`);
  }
  console.log('\nTotal:', data.length);
}

run().catch(e => { console.error(e); process.exit(1); });
