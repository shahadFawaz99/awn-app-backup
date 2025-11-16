require('dotenv').config();
const supabase = require('../utils/supabase');

async function run() {
  const slug = process.argv[2] || 'abdullah-alshahrani';
  try {
    let data = null;
    try {
      const bySlug = await supabase.from('therapists').select('id,slug,auth_user_id').eq('slug', slug).maybeSingle();
      if (!bySlug.error && bySlug.data) data = bySlug.data;
      else {
        // try by id if the input looks like a UUID
        const uuidRe = /^[0-9a-fA-F-]{36}$/;
        if (uuidRe.test(slug)) {
          const byId = await supabase.from('therapists').select('id,slug,auth_user_id').eq('id', slug).maybeSingle();
          if (!byId.error && byId.data) data = byId.data;
        }
      }

      if (!data) {
        console.log('No therapist found for', slug);
        process.exit(0);
      }

      console.log('Result for', slug, ':', JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Unexpected:', e);
    process.exit(1);
  }
}

run();
