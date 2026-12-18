// www.giamat13.com -> giamat13.com (301); everything else is served from static assets.
export default {
  fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname.startsWith('www.')) { u.hostname = u.hostname.slice(4); return Response.redirect(u.href, 301); }
    return env.ASSETS.fetch(req);
  },
};
