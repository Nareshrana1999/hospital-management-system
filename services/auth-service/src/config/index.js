require('dotenv').config();

const config = {
  environment: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT) || 3001,
  
  // Database configuration
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'hms_auth',
    username: process.env.DB_USERNAME || 'hms_user',
    password: process.env.DB_PASSWORD || 'hms_password',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    pool: {
      min: parseInt(process.env.DB_POOL_MIN) || 2,
      max: parseInt(process.env.DB_POOL_MAX) || 10
    }
  },
  
  // Redis configuration
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || null,
    db: parseInt(process.env.REDIS_DB) || 0,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3
  },
  
  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: process.env.JWT_ISSUER || 'hms-auth-service',
    audience: process.env.JWT_AUDIENCE || 'hms-api'
  },
  
  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET || 'your-super-secret-session-key-change-in-production',
    maxAge: parseInt(process.env.SESSION_MAX_AGE) || 24 * 60 * 60 * 1000, // 24 hours
    secure: process.env.SESSION_SECURE === 'true',
    httpOnly: true,
    sameSite: 'strict'
  },
  
  // OIDC configuration
  oidc: {
    enabled: process.env.OIDC_ENABLED === 'true',
    clientID: process.env.OIDC_CLIENT_ID || '',
    clientSecret: process.env.OIDC_CLIENT_SECRET || '',
    issuerBaseURL: process.env.OIDC_ISSUER_BASE_URL || '',
    baseURL: process.env.OIDC_BASE_URL || 'http://localhost:3001',
    secret: process.env.OIDC_SECRET || 'your-oidc-secret',
    routes: {
      login: '/api/auth/oidc/login',
      logout: '/api/auth/oidc/logout',
      callback: '/api/auth/oidc/callback'
    }
  },
  
  // MFA configuration
  mfa: {
    enabled: process.env.MFA_ENABLED === 'true',
    issuer: process.env.MFA_ISSUER || 'Hospital Management System',
    window: parseInt(process.env.MFA_WINDOW) || 1,
    step: parseInt(process.env.MFA_STEP) || 30
  },
  
  // Email configuration
  email: {
    enabled: process.env.EMAIL_ENABLED === 'true',
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || ''
    },
    from: process.env.EMAIL_FROM || 'noreply@hospital.com'
  },
  
  // Rate limiting
  rateLimit: {
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX) || 100,
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutes
    authMaxRequests: parseInt(process.env.RATE_LIMIT_AUTH_MAX) || 5,
    authWindowMs: parseInt(process.env.RATE_LIMIT_AUTH_WINDOW) || 15 * 60 * 1000
  },
  
  // CORS configuration
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
    credentials: true
  },
  
  // Password policy
  passwordPolicy: {
    minLength: parseInt(process.env.PASSWORD_MIN_LENGTH) || 12,
    requireUppercase: process.env.PASSWORD_REQUIRE_UPPERCASE !== 'false',
    requireLowercase: process.env.PASSWORD_REQUIRE_LOWERCASE !== 'false',
    requireNumbers: process.env.PASSWORD_REQUIRE_NUMBERS !== 'false',
    requireSpecialChars: process.env.PASSWORD_REQUIRE_SPECIAL !== 'false',
    maxAge: parseInt(process.env.PASSWORD_MAX_AGE) || 90 * 24 * 60 * 60 * 1000, // 90 days
    historyCount: parseInt(process.env.PASSWORD_HISTORY_COUNT) || 5
  },
  
  // Account lockout policy
  lockoutPolicy: {
    maxAttempts: parseInt(process.env.LOCKOUT_MAX_ATTEMPTS) || 5,
    lockoutDuration: parseInt(process.env.LOCKOUT_DURATION) || 30 * 60 * 1000, // 30 minutes
    resetAttemptsAfter: parseInt(process.env.LOCKOUT_RESET_AFTER) || 15 * 60 * 1000 // 15 minutes
  },
  
  // Audit logging
  audit: {
    enabled: process.env.AUDIT_ENABLED !== 'false',
    logLevel: process.env.AUDIT_LOG_LEVEL || 'info',
    retentionDays: parseInt(process.env.AUDIT_RETENTION_DAYS) || 2555, // 7 years for HIPAA
    sensitiveFields: [
      'password',
      'passwordHash',
      'secret',
      'token',
      'refreshToken',
      'mfaSecret',
      'privateKey'
    ]
  },
  
  // File upload configuration
  upload: {
    maxFileSize: parseInt(process.env.UPLOAD_MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
    allowedTypes: process.env.UPLOAD_ALLOWED_TYPES ? 
      process.env.UPLOAD_ALLOWED_TYPES.split(',') : 
      ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    uploadPath: process.env.UPLOAD_PATH || './uploads'
  },
  
  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
    file: {
      enabled: process.env.LOG_FILE_ENABLED === 'true',
      path: process.env.LOG_FILE_PATH || './logs',
      maxSize: process.env.LOG_FILE_MAX_SIZE || '20m',
      maxFiles: parseInt(process.env.LOG_FILE_MAX_FILES) || 5
    }
  },
  
  // Security headers
  security: {
    hsts: {
      maxAge: parseInt(process.env.HSTS_MAX_AGE) || 31536000, // 1 year
      includeSubDomains: process.env.HSTS_INCLUDE_SUBDOMAINS !== 'false',
      preload: process.env.HSTS_PRELOAD !== 'false'
    },
    csp: {
      enabled: process.env.CSP_ENABLED !== 'false',
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"]
      }
    }
  },
  
  // Feature flags
  features: {
    registration: process.env.FEATURE_REGISTRATION !== 'false',
    passwordReset: process.env.FEATURE_PASSWORD_RESET !== 'false',
    mfa: process.env.FEATURE_MFA !== 'false',
    oidc: process.env.FEATURE_OIDC !== 'false',
    auditLogging: process.env.FEATURE_AUDIT_LOGGING !== 'false',
    sessionManagement: process.env.FEATURE_SESSION_MANAGEMENT !== 'false'
  },
  
  // External services
  external: {
    ldap: {
      enabled: process.env.LDAP_ENABLED === 'true',
      url: process.env.LDAP_URL || '',
      bindDN: process.env.LDAP_BIND_DN || '',
      bindCredentials: process.env.LDAP_BIND_CREDENTIALS || '',
      searchBase: process.env.LDAP_SEARCH_BASE || '',
      searchFilter: process.env.LDAP_SEARCH_FILTER || '(uid={{username}})'
    },
    activeDirectory: {
      enabled: process.env.AD_ENABLED === 'true',
      url: process.env.AD_URL || '',
      baseDN: process.env.AD_BASE_DN || '',
      username: process.env.AD_USERNAME || '',
      password: process.env.AD_PASSWORD || ''
    }
  }
};

// Validation
const requiredEnvVars = [
  'JWT_SECRET',
  'SESSION_SECRET'
];

if (config.oidc.enabled) {
  requiredEnvVars.push(
    'OIDC_CLIENT_ID',
    'OIDC_CLIENT_SECRET',
    'OIDC_ISSUER_BASE_URL'
  );
}

if (config.email.enabled) {
  requiredEnvVars.push(
    'EMAIL_HOST',
    'EMAIL_USER',
    'EMAIL_PASS'
  );
}

const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('Missing required environment variables:', missingEnvVars);
  process.exit(1);
}

module.exports = config;
