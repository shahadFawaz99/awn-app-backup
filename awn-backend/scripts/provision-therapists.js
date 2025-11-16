#!/usr/bin/env node
/*
  Bulk-provision Supabase Auth users for therapists and link auth_user_id.
  Requirements:
    - SUPABASE_URL
    - SUPABASE_SERVICE_ROLE_KEY
  Optional:
    - PROVISION_DEFAULT_PASSWORD (fallback default)
    - PROVISION_EMAIL_DOMAIN (default: awn.local)
    - PROVISION_ONLY_MISSING ("true" to only provision when auth_user_id is null)

  Usage:
    node scripts/provision-therapists.js [--password "StrongPass123!"] [--domain mydomain.test]
*/

const { createClient } = require('@supabase/supabase-js')
const dotenv = require('dotenv')

dotenv.config()

function parseArgs() {
  const args = process.argv.slice(2)
  const out = {}
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--password') { out.password = args[++i]; continue }
    if (a === '--domain') { out.domain = args[++i]; continue }
  }
  return out
}

async function main() {
  const url = process.env.SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
  if (!url || !service) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env')
    process.exit(1)
  }

  const cli = parseArgs()
  const defaultPassword = cli.password || process.env.PROVISION_DEFAULT_PASSWORD || null
  const emailDomain = cli.domain || process.env.PROVISION_EMAIL_DOMAIN || 'awn.local'
  const onlyMissing = String(process.env.PROVISION_ONLY_MISSING || '').toLowerCase() === 'true'

  const admin = createClient(url, service)

  // fetch therapists
  const { data: therapists, error } = await admin
    .from('therapists')
    .select('id, slug, auth_user_id')
    .order('slug', { ascending: true })

  if (error) {
    console.error('Failed to read therapists:', error.message)
    process.exit(1)
  }

  const results = []

  for (const t of therapists || []) {
    try {
      if (!t.slug && !t.id) throw new Error('therapist row missing slug/id')
      if (onlyMissing && t.auth_user_id) {
        results.push({ slug: t.slug, skipped: true, reason: 'already linked' })
        continue
      }

      const email = `${(t.slug || String(t.id)).toLowerCase()}@${emailDomain}`
      // Decide password
      let password = defaultPassword
      if (!password) {
        const base = (t.slug || String(t.id)).replace(/[^a-zA-Z0-9]/g, '').slice(-6)
        password = `Awn@${new Date().getFullYear()}${base || 'Dev1'}`
      }

      // Create or fetch user
      let user = null
      try {
        const { data, error } = await admin.auth.admin.createUser({
          email: email.toLowerCase(),
          password,
          email_confirm: true
        })
        if (error) throw error
        user = data?.user || null
      } catch (e) {
        // If already exists, update password
        const all = await admin.auth.admin.listUsers()
        const existing = all.data?.users?.find(u => (u.email || '').toLowerCase() === email.toLowerCase())
        if (!existing) throw e
        await admin.auth.admin.updateUserById(existing.id, { password })
        user = existing
      }

      // Link therapist.auth_user_id
      if (user?.id) {
        await admin.from('therapists').update({ auth_user_id: user.id }).eq('id', t.id)
      }

      results.push({ slug: t.slug, email, password, userId: user?.id || null, success: true })
    } catch (e) {
      results.push({ slug: t.slug, error: e?.message || String(e), success: false })
    }
  }

  // Print a simple table
  console.log('\nProvision results:')
  for (const r of results) {
    if (r.success) console.log(`  - ${r.slug}: ${r.email} | ${r.password}`)
    else if (r.skipped) console.log(`  - ${r.slug}: skipped (${r.reason})`)
    else console.log(`  - ${r.slug}: ERROR ${r.error}`)
  }

  console.log(`\nDone. Total: ${results.length}`)
}

main().catch(err => { console.error(err); process.exit(1) })
