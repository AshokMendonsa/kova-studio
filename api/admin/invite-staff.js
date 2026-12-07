import { buildServerAppUrl } from '../_app-url.js';

/**
 * Admin-only serverless endpoint to invite/provision a real Supabase staff account.
 * Verifies the caller's Supabase access token + admin role in public.profiles
 * before using SUPABASE_SERVICE_ROLE_KEY.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(501).json({
      error:
        'SUPABASE_SERVICE_ROLE_KEY is not configured in server environment. Have the staff user sign up at /staff/login (or /account) and promote them to staff in Admin -> Users.',
    });
  }

  const authHeader = req.headers.authorization || '';
  const callerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!callerToken) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }

  try {
    // 1. Verify caller identity via Supabase Auth
    const callerResp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: anonKey || serviceRoleKey,
        Authorization: `Bearer ${callerToken}`,
      },
    });
    if (!callerResp.ok) {
      return res.status(401).json({ error: 'Invalid or expired admin session.' });
    }
    const callerUser = await callerResp.json();

    // 2. Verify caller has active role = admin in public.profiles
    const profileCheck = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(callerUser.id)}&select=role,is_active`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );
    const profiles = await profileCheck.json();
    const callerProfile = Array.isArray(profiles) ? profiles[0] : null;
    if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.is_active === false) {
      return res.status(403).json({ error: 'Forbidden: Only active Admins can provision staff.' });
    }

    const {
      email,
      full_name = '',
      phone = '',
      role = 'staff',
      staff_title = 'Operations Associate',
      department = 'Operations',
      permissions = {},
    } = req.body || {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    const cleanRole = role === 'admin' ? 'admin' : 'staff';

    // 3. Invite staff member via Supabase Auth Admin API (sends email verification link)
    const redirectTo = buildServerAppUrl('/staff/login', process.env, req);
    const inviteResp = await fetch(`${supabaseUrl}/auth/v1/invite`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: cleanEmail,
        data: { full_name: String(full_name || '').trim() || 'KOVA Staff' },
        ...(redirectTo ? { redirect_to: redirectTo } : {}),
      }),
    });

    const inviteJson = await inviteResp.json();
    let userId = inviteJson?.id || inviteJson?.user?.id || null;

    if (!inviteResp.ok) {
      // Check if profile already exists cleanly
      const existingResp = await fetch(
        `${supabaseUrl}/rest/v1/profiles?email=eq.${encodeURIComponent(cleanEmail)}&select=id`,
        {
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        }
      );
      const existingList = await existingResp.json();
      if (Array.isArray(existingList) && existingList[0]?.id) {
        userId = existingList[0].id;
      } else {
        return res.status(inviteResp.status).json({
          error: inviteJson?.msg || inviteJson?.error_description || 'Could not invite staff email.',
        });
      }
    }

    // 4. Upsert/update profile role, permissions & staff metadata
    const upsertResp = await fetch(`${supabaseUrl}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        id: userId,
        email: cleanEmail,
        full_name: String(full_name || '').trim() || 'KOVA Staff',
        phone: String(phone || '').trim(),
        role: cleanRole,
        staff_title: String(staff_title || '').trim(),
        department: String(department || '').trim(),
        is_active: true,
        permissions,
      }),
    });

    const upserted = await upsertResp.json();
    const profileRow = Array.isArray(upserted) ? upserted[0] : upserted;
    return res.status(200).json({ ok: true, profile: profileRow });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Staff provisioning failed.' });
  }
}
