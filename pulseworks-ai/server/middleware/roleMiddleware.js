export const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: { message: "Please log in to continue." },
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      error: { message: "Administrator access is required." },
    });
  }

  return next();
};