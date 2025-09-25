const { Model } = require('objection');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

class User extends Model {
  static get tableName() {
    return 'users';
  }

  static get idColumn() {
    return 'id';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['email', 'passwordHash', 'roleId', 'status'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email', maxLength: 255 },
        passwordHash: { type: 'string', minLength: 60, maxLength: 60 },
        firstName: { type: 'string', maxLength: 100 },
        lastName: { type: 'string', maxLength: 100 },
        phone: { type: 'string', maxLength: 20 },
        roleId: { type: 'string', format: 'uuid' },
        status: { type: 'string', enum: ['active', 'inactive', 'locked', 'pending'] },
        emailVerified: { type: 'boolean', default: false },
        mfaEnabled: { type: 'boolean', default: false },
        mfaSecret: { type: 'string' },
        lastLoginAt: { type: 'string', format: 'date-time' },
        passwordChangedAt: { type: 'string', format: 'date-time' },
        failedLoginAttempts: { type: 'integer', minimum: 0, default: 0 },
        lockedUntil: { type: 'string', format: 'date-time' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    };
  }

  static get relationMappings() {
    const Role = require('./Role');
    const Session = require('./Session');
    const AuditLog = require('./AuditLog');
    const PasswordHistory = require('./PasswordHistory');

    return {
      role: {
        relation: Model.BelongsToOneRelation,
        modelClass: Role,
        join: {
          from: 'users.roleId',
          to: 'roles.id'
        }
      },
      sessions: {
        relation: Model.HasManyRelation,
        modelClass: Session,
        join: {
          from: 'users.id',
          to: 'sessions.userId'
        }
      },
      auditLogs: {
        relation: Model.HasManyRelation,
        modelClass: AuditLog,
        join: {
          from: 'users.id',
          to: 'audit_logs.userId'
        }
      },
      passwordHistory: {
        relation: Model.HasManyRelation,
        modelClass: PasswordHistory,
        join: {
          from: 'users.id',
          to: 'password_history.userId'
        }
      }
    };
  }

  // Virtual fields
  get fullName() {
    return `${this.firstName || ''} ${this.lastName || ''}`.trim();
  }

  get isLocked() {
    return this.lockedUntil && new Date(this.lockedUntil) > new Date();
  }

  get isActive() {
    return this.status === 'active' && !this.isLocked;
  }

  // Instance methods
  async validatePassword(password) {
    if (!password || !this.passwordHash) {
      return false;
    }
    return bcrypt.compare(password, this.passwordHash);
  }

  async setPassword(password) {
    const saltRounds = 12;
    this.passwordHash = await bcrypt.hash(password, saltRounds);
    this.passwordChangedAt = new Date().toISOString();
  }

  async incrementFailedLoginAttempts() {
    this.failedLoginAttempts = (this.failedLoginAttempts || 0) + 1;
    
    if (this.failedLoginAttempts >= config.lockoutPolicy.maxAttempts) {
      this.lockedUntil = new Date(Date.now() + config.lockoutPolicy.lockoutDuration).toISOString();
    }
    
    await this.$query().patch({
      failedLoginAttempts: this.failedLoginAttempts,
      lockedUntil: this.lockedUntil
    });
  }

  async resetFailedLoginAttempts() {
    this.failedLoginAttempts = 0;
    this.lockedUntil = null;
    
    await this.$query().patch({
      failedLoginAttempts: 0,
      lockedUntil: null
    });
  }

  async updateLastLogin() {
    this.lastLoginAt = new Date().toISOString();
    await this.$query().patch({ lastLoginAt: this.lastLoginAt });
  }

  async enableMFA(secret) {
    this.mfaEnabled = true;
    this.mfaSecret = secret;
    await this.$query().patch({
      mfaEnabled: true,
      mfaSecret: secret
    });
  }

  async disableMFA() {
    this.mfaEnabled = false;
    this.mfaSecret = null;
    await this.$query().patch({
      mfaEnabled: false,
      mfaSecret: null
    });
  }

  async verifyEmail() {
    this.emailVerified = true;
    await this.$query().patch({ emailVerified: true });
  }

  async activate() {
    this.status = 'active';
    await this.$query().patch({ status: 'active' });
  }

  async deactivate() {
    this.status = 'inactive';
    await this.$query().patch({ status: 'inactive' });
  }

  // Static methods
  static async findByEmail(email) {
    return this.query().where('email', email.toLowerCase()).first();
  }

  static async createUser(userData) {
    const user = new this();
    user.id = uuidv4();
    user.email = userData.email.toLowerCase();
    user.firstName = userData.firstName;
    user.lastName = userData.lastName;
    user.phone = userData.phone;
    user.roleId = userData.roleId;
    user.status = userData.status || 'pending';
    user.emailVerified = false;
    user.mfaEnabled = false;
    user.failedLoginAttempts = 0;
    user.createdAt = new Date().toISOString();
    user.updatedAt = new Date().toISOString();

    if (userData.password) {
      await user.setPassword(userData.password);
    }

    return this.query().insert(user);
  }

  static async authenticate(email, password) {
    const user = await this.findByEmail(email);
    
    if (!user) {
      return null;
    }

    if (!user.isActive) {
      throw new Error('Account is not active');
    }

    if (user.isLocked) {
      throw new Error('Account is locked due to too many failed login attempts');
    }

    const isValidPassword = await user.validatePassword(password);
    
    if (!isValidPassword) {
      await user.incrementFailedLoginAttempts();
      throw new Error('Invalid credentials');
    }

    await user.resetFailedLoginAttempts();
    await user.updateLastLogin();

    return user;
  }

  static async searchUsers(searchTerm, filters = {}) {
    let query = this.query()
      .withGraphFetched('role')
      .orderBy('createdAt', 'desc');

    if (searchTerm) {
      query = query.where((builder) => {
        builder
          .where('email', 'ilike', `%${searchTerm}%`)
          .orWhere('firstName', 'ilike', `%${searchTerm}%`)
          .orWhere('lastName', 'ilike', `%${searchTerm}%`)
          .orWhere('phone', 'ilike', `%${searchTerm}%`);
      });
    }

    if (filters.status) {
      query = query.where('status', filters.status);
    }

    if (filters.roleId) {
      query = query.where('roleId', filters.roleId);
    }

    if (filters.emailVerified !== undefined) {
      query = query.where('emailVerified', filters.emailVerified);
    }

    if (filters.mfaEnabled !== undefined) {
      query = query.where('mfaEnabled', filters.mfaEnabled);
    }

    return query;
  }

  static async getUsersWithPagination(page = 1, limit = 10, searchTerm = '', filters = {}) {
    const offset = (page - 1) * limit;
    
    const query = await this.searchUsers(searchTerm, filters);
    
    const [users, total] = await Promise.all([
      query.limit(limit).offset(offset),
      query.resultSize()
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async getActiveUsersCount() {
    return this.query()
      .where('status', 'active')
      .where('lockedUntil', null)
      .resultSize();
  }

  static async getUsersByRole(roleId) {
    return this.query()
      .where('roleId', roleId)
      .where('status', 'active')
      .withGraphFetched('role');
  }

  static async getRecentlyActiveUsers(days = 7) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.query()
      .where('lastLoginAt', '>=', cutoffDate.toISOString())
      .orderBy('lastLoginAt', 'desc')
      .withGraphFetched('role');
  }

  static async getLockedUsers() {
    return this.query()
      .where('lockedUntil', '>', new Date().toISOString())
      .withGraphFetched('role');
  }

  static async getUsersWithMFA() {
    return this.query()
      .where('mfaEnabled', true)
      .where('status', 'active')
      .withGraphFetched('role');
  }

  // Password policy validation
  static validatePasswordStrength(password) {
    const policy = config.passwordPolicy;
    const errors = [];

    if (password.length < policy.minLength) {
      errors.push(`Password must be at least ${policy.minLength} characters long`);
    }

    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (policy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (policy.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Check if password is in history
  async isPasswordInHistory(password) {
    const PasswordHistory = require('./PasswordHistory');
    const history = await PasswordHistory.query()
      .where('userId', this.id)
      .orderBy('createdAt', 'desc')
      .limit(config.passwordPolicy.historyCount);

    for (const record of history) {
      const isMatch = await bcrypt.compare(password, record.passwordHash);
      if (isMatch) {
        return true;
      }
    }

    return false;
  }

  // Add password to history
  async addPasswordToHistory(password) {
    const PasswordHistory = require('./PasswordHistory');
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    await PasswordHistory.query().insert({
      id: uuidv4(),
      userId: this.id,
      passwordHash,
      createdAt: new Date().toISOString()
    });

    // Clean up old history records
    const PasswordHistoryModel = require('./PasswordHistory');
    await PasswordHistoryModel.query()
      .where('userId', this.id)
      .orderBy('createdAt', 'desc')
      .offset(config.passwordPolicy.historyCount)
      .del();
  }

  // Check if password needs to be changed
  needsPasswordChange() {
    if (!this.passwordChangedAt) {
      return true;
    }

    const passwordAge = Date.now() - new Date(this.passwordChangedAt).getTime();
    return passwordAge > config.passwordPolicy.maxAge;
  }

  // Get days until password expires
  getDaysUntilPasswordExpiry() {
    if (!this.passwordChangedAt) {
      return 0;
    }

    const passwordAge = Date.now() - new Date(this.passwordChangedAt).getTime();
    const daysRemaining = Math.ceil((config.passwordPolicy.maxAge - passwordAge) / (1000 * 60 * 60 * 24));
    
    return Math.max(0, daysRemaining);
  }

  // Serialize user for JWT
  toJSON() {
    const user = { ...this };
    delete user.passwordHash;
    delete user.mfaSecret;
    return user;
  }

  // Serialize user for session
  toSession() {
    return {
      id: this.id,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      roleId: this.roleId,
      status: this.status,
      emailVerified: this.emailVerified,
      mfaEnabled: this.mfaEnabled
    };
  }
}

module.exports = User;
