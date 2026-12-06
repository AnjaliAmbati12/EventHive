
const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Missing or invalid Authorization header. Please log in again.",
    });
  }

  const token = authHeader.split(" ")[1];

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from the server environment.");
    return res.status(500).json({
      message: "Server authentication configuration is missing.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.error("JWT verification failed:", error.message);

    return res.status(401).json({
      message: "Login session is invalid or expired. Please log in again.",
    });
  }
};

const organizerOnly = (req, res, next) => {
  if (req.user && req.user.role === "organizer") {
    return next();
  }

  return res.status(403).json({
    message: "Access denied. Organizers only.",
  });
};

module.exports = { protect, organizerOnly };
