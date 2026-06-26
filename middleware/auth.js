// middleware/auth.js
function requireAuth(req, res, next) {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.redirect("/admin/login");
}

module.exports = { requireAuth };
