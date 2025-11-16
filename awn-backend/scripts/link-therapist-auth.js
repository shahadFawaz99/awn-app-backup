require('dotenv').config();
const fetch = global.fetch || require('node-fetch');
const supabase = require('../utils/supabase');

async function run() {
  const slug = process.argv[2] || 'abdullah-alshahrani';
  const email = process.argv[3] || `${slug}@awn.local`;
  const password = process.argv[4] || 'TempPass123!';

  try {
    console.log('Logging in specialist via backend to obtain user id...');
    const resp = await fetch('http://localhost:5001/api/auth/specialists/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const loginJson = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      console.error('Login failed:', loginJson);
      process.exit(2);
    }

    const userId = loginJson?.user?.id;
    if (!userId) {
      console.error('No user id returned from login');
      process.exit(2);
    }
    console.log('Logged in user id:', userId);

    const q = await supabase.from('therapists').select('id,slug,auth_user_id').eq('slug', slug).maybeSingle();
    if (q.error) {
      console.error('Error querying therapist:', q.error.message || q.error);
      process.exit(2);
    }
    if (!q.data) {
      console.error('Therapist not found for slug:', slug);
      process.exit(1);
    }
    console.log('Therapist row before:', q.data);

    if (q.data.auth_user_id) {
      console.log('Therapist already linked to auth_user_id:', q.data.auth_user_id);
      process.exit(0);
    }

    const up = await supabase.from('therapists').update({ auth_user_id: userId }).eq('id', q.data.id).select().maybeSingle();
    if (up.error) {
      console.error('Failed to update therapist:', up.error.message || up.error);
      process.exit(2);
    }

    console.log('Therapist row after:', up.data || '(no data returned)');
    process.exit(0);

  } catch (e) {
    console.error('Unexpected:', e);
    process.exit(1);
  }
}

run();
