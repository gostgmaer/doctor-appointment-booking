export default () => ({
  port: parseInt(process.env.PORT ?? "3800", 10),
  apiPrefix: process.env.API_PREFIX ?? "api/v1",
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/doctor-booking",
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3001',
  auth: {
    jwtSecret: process.env.AUTH_JWT_SECRET ?? "",
    jwtIssuer: process.env.AUTH_JWT_ISSUER ?? '',
    authServiceUrl: process.env.AUTH_SERVICE_URL ?? "http://localhost:3100/api/v1/iam",
  },
  files: {
    uploadServiceUrl: process.env.FILE_UPLOAD_SERVICE_URL ?? "http://localhost:4001/api/files",
  },
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  enableSwagger: process.env.ENABLE_SWAGGER !== "false",
});