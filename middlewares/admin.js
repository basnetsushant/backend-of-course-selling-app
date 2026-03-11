const { JWT_ADMIN_PASSWORD } = require("../config");
const jwt = require("jsonwebtoken");
function adminMiddleware(req, res, next) {
  try {
    const token = req.headers.authorization;

    if (!token) {
      return res.status(403).json({
        message: "Token Missing!!",
      });
    }

    const decodedInfo = jwt.verify(token, JWT_ADMIN_PASSWORD);

    if (!decodedInfo) {
      return res.status(403).json({
        message: "Invalid token",
      });
    }
    req.userId = decodedInfo.id;
    next();
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
      error,
    });
  }
}

module.exports = adminMiddleware;
