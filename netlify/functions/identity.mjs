/**
 * Netlify Identity Event Function (v2)
 * Automatically assigns the "member" role on every new signup.
 * If ADMIN_EMAIL env var matches the signing-up user, grants ["member", "admin"].
 */
export default {
  userSignup(event) {
    const email = String(event.user && event.user.email ? event.user.email : '').trim().toLowerCase();
    const ownerEmail = String(
      (typeof Netlify !== 'undefined' && Netlify.env && Netlify.env.get('ADMIN_EMAIL')) || ''
    )
      .trim()
      .toLowerCase();

    const roles = ownerEmail && email && email === ownerEmail ? ['member', 'admin'] : ['member'];

    return {
      user: {
        ...event.user,
        appMetadata: {
          ...(event.user.appMetadata || {}),
          roles
        }
      }
    };
  }
};
