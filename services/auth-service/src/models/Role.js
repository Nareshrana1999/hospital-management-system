const { Model } = require('objection');
const { v4: uuidv4 } = require('uuid');

class Role extends Model {
  static get tableName() {
    return 'roles';
  }

  static get idColumn() {
    return 'id';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['name', 'description', 'permissions'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', maxLength: 100 },
        description: { type: 'string', maxLength: 500 },
        permissions: { type: 'array', items: { type: 'string' } },
        isSystem: { type: 'boolean', default: false },
        isActive: { type: 'boolean', default: true },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    };
  }

  static get relationMappings() {
    const User = require('./User');

    return {
      users: {
        relation: Model.HasManyRelation,
        modelClass: User,
        join: {
          from: 'roles.id',
          to: 'users.roleId'
        }
      }
    };
  }

  // Static methods
  static async createRole(roleData) {
    const role = new this();
    role.id = uuidv4();
    role.name = roleData.name;
    role.description = roleData.description;
    role.permissions = roleData.permissions || [];
    role.isSystem = roleData.isSystem || false;
    role.isActive = roleData.isActive !== undefined ? roleData.isActive : true;
    role.createdAt = new Date().toISOString();
    role.updatedAt = new Date().toISOString();

    return this.query().insert(role);
  }

  static async findByName(name) {
    return this.query().where('name', name).first();
  }

  static async getActiveRoles() {
    return this.query()
      .where('isActive', true)
      .orderBy('name');
  }

  static async getSystemRoles() {
    return this.query()
      .where('isSystem', true)
      .orderBy('name');
  }

  static async getCustomRoles() {
    return this.query()
      .where('isSystem', false)
      .where('isActive', true)
      .orderBy('name');
  }

  static async searchRoles(searchTerm, filters = {}) {
    let query = this.query().orderBy('name');

    if (searchTerm) {
      query = query.where((builder) => {
        builder
          .where('name', 'ilike', `%${searchTerm}%`)
          .orWhere('description', 'ilike', `%${searchTerm}%`);
      });
    }

    if (filters.isActive !== undefined) {
      query = query.where('isActive', filters.isActive);
    }

    if (filters.isSystem !== undefined) {
      query = query.where('isSystem', filters.isSystem);
    }

    return query;
  }

  static async getRolesWithPagination(page = 1, limit = 10, searchTerm = '', filters = {}) {
    const offset = (page - 1) * limit;
    
    const query = await this.searchRoles(searchTerm, filters);
    
    const [roles, total] = await Promise.all([
      query.limit(limit).offset(offset),
      query.resultSize()
    ]);

    return {
      roles,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // Instance methods
  async updateRole(roleData) {
    this.name = roleData.name || this.name;
    this.description = roleData.description || this.description;
    this.permissions = roleData.permissions || this.permissions;
    this.isActive = roleData.isActive !== undefined ? roleData.isActive : this.isActive;
    this.updatedAt = new Date().toISOString();

    return this.$query().patch({
      name: this.name,
      description: this.description,
      permissions: this.permissions,
      isActive: this.isActive,
      updatedAt: this.updatedAt
    });
  }

  async deactivate() {
    this.isActive = false;
    this.updatedAt = new Date().toISOString();
    
    return this.$query().patch({
      isActive: false,
      updatedAt: this.updatedAt
    });
  }

  async activate() {
    this.isActive = true;
    this.updatedAt = new Date().toISOString();
    
    return this.$query().patch({
      isActive: true,
      updatedAt: this.updatedAt
    });
  }

  hasPermission(permission) {
    return this.permissions && this.permissions.includes(permission);
  }

  hasAnyPermission(permissions) {
    if (!this.permissions || !Array.isArray(permissions)) {
      return false;
    }
    return permissions.some(permission => this.permissions.includes(permission));
  }

  hasAllPermissions(permissions) {
    if (!this.permissions || !Array.isArray(permissions)) {
      return false;
    }
    return permissions.every(permission => this.permissions.includes(permission));
  }

  addPermission(permission) {
    if (!this.permissions) {
      this.permissions = [];
    }
    if (!this.permissions.includes(permission)) {
      this.permissions.push(permission);
    }
  }

  removePermission(permission) {
    if (this.permissions) {
      this.permissions = this.permissions.filter(p => p !== permission);
    }
  }

  // Predefined system roles
  static async createSystemRoles() {
    const systemRoles = [
      {
        name: 'Super Admin',
        description: 'Full system access with all permissions',
        permissions: ['*'],
        isSystem: true
      },
      {
        name: 'Hospital Admin',
        description: 'Hospital administration and management',
        permissions: [
          'users.create',
          'users.read',
          'users.update',
          'users.delete',
          'roles.read',
          'patients.create',
          'patients.read',
          'patients.update',
          'patients.delete',
          'doctors.create',
          'doctors.read',
          'doctors.update',
          'doctors.delete',
          'appointments.create',
          'appointments.read',
          'appointments.update',
          'appointments.delete',
          'billing.create',
          'billing.read',
          'billing.update',
          'billing.delete',
          'inventory.create',
          'inventory.read',
          'inventory.update',
          'inventory.delete',
          'reports.read',
          'audit.read'
        ],
        isSystem: true
      },
      {
        name: 'Doctor',
        description: 'Medical doctor with patient care permissions',
        permissions: [
          'patients.read',
          'patients.update',
          'appointments.create',
          'appointments.read',
          'appointments.update',
          'orders.create',
          'orders.read',
          'orders.update',
          'lab_results.read',
          'lab_results.update',
          'prescriptions.create',
          'prescriptions.read',
          'prescriptions.update',
          'notes.create',
          'notes.read',
          'notes.update'
        ],
        isSystem: true
      },
      {
        name: 'Nurse',
        description: 'Nursing staff with patient care permissions',
        permissions: [
          'patients.read',
          'patients.update',
          'appointments.read',
          'appointments.update',
          'vitals.create',
          'vitals.read',
          'vitals.update',
          'medications.administer',
          'medications.read',
          'notes.create',
          'notes.read',
          'notes.update'
        ],
        isSystem: true
      },
      {
        name: 'Lab Technician',
        description: 'Laboratory technician with lab management permissions',
        permissions: [
          'patients.read',
          'orders.read',
          'lab_results.create',
          'lab_results.read',
          'lab_results.update',
          'lab_equipment.read',
          'lab_equipment.update'
        ],
        isSystem: true
      },
      {
        name: 'Pharmacist',
        description: 'Pharmacy staff with medication management permissions',
        permissions: [
          'patients.read',
          'prescriptions.read',
          'prescriptions.update',
          'medications.dispense',
          'medications.read',
          'inventory.read',
          'inventory.update'
        ],
        isSystem: true
      },
      {
        name: 'Receptionist',
        description: 'Front desk staff with patient registration and scheduling permissions',
        permissions: [
          'patients.create',
          'patients.read',
          'patients.update',
          'appointments.create',
          'appointments.read',
          'appointments.update',
          'appointments.delete',
          'billing.read',
          'billing.update'
        ],
        isSystem: true
      },
      {
        name: 'Billing Specialist',
        description: 'Billing and insurance management staff',
        permissions: [
          'patients.read',
          'billing.create',
          'billing.read',
          'billing.update',
          'billing.delete',
          'insurance.read',
          'insurance.update',
          'reports.read'
        ],
        isSystem: true
      },
      {
        name: 'Auditor',
        description: 'Compliance and audit staff with read-only access',
        permissions: [
          'audit.read',
          'reports.read',
          'users.read',
          'patients.read',
          'appointments.read',
          'billing.read'
        ],
        isSystem: true
      },
      {
        name: 'IT Support',
        description: 'IT support staff with system maintenance permissions',
        permissions: [
          'users.read',
          'users.update',
          'system.read',
          'system.update',
          'logs.read',
          'backup.read',
          'backup.create'
        ],
        isSystem: true
      }
    ];

    const createdRoles = [];
    
    for (const roleData of systemRoles) {
      const existingRole = await this.findByName(roleData.name);
      if (!existingRole) {
        const role = await this.createRole(roleData);
        createdRoles.push(role);
      }
    }

    return createdRoles;
  }

  // Permission definitions
  static getPermissionDefinitions() {
    return {
      // User management
      'users.create': 'Create new users',
      'users.read': 'View user information',
      'users.update': 'Update user information',
      'users.delete': 'Delete users',
      'users.activate': 'Activate user accounts',
      'users.deactivate': 'Deactivate user accounts',
      'users.reset_password': 'Reset user passwords',
      
      // Role management
      'roles.create': 'Create new roles',
      'roles.read': 'View role information',
      'roles.update': 'Update role information',
      'roles.delete': 'Delete roles',
      
      // Patient management
      'patients.create': 'Create new patient records',
      'patients.read': 'View patient information',
      'patients.update': 'Update patient information',
      'patients.delete': 'Delete patient records',
      'patients.merge': 'Merge duplicate patient records',
      
      // Doctor management
      'doctors.create': 'Create doctor profiles',
      'doctors.read': 'View doctor information',
      'doctors.update': 'Update doctor information',
      'doctors.delete': 'Delete doctor profiles',
      
      // Appointment management
      'appointments.create': 'Create appointments',
      'appointments.read': 'View appointments',
      'appointments.update': 'Update appointments',
      'appointments.delete': 'Cancel appointments',
      
      // Order management
      'orders.create': 'Create medical orders',
      'orders.read': 'View medical orders',
      'orders.update': 'Update medical orders',
      'orders.delete': 'Cancel medical orders',
      
      // Lab results
      'lab_results.create': 'Create lab results',
      'lab_results.read': 'View lab results',
      'lab_results.update': 'Update lab results',
      'lab_results.delete': 'Delete lab results',
      
      // Prescriptions
      'prescriptions.create': 'Create prescriptions',
      'prescriptions.read': 'View prescriptions',
      'prescriptions.update': 'Update prescriptions',
      'prescriptions.delete': 'Cancel prescriptions',
      
      // Medications
      'medications.dispense': 'Dispense medications',
      'medications.read': 'View medication information',
      'medications.update': 'Update medication information',
      
      // Vitals
      'vitals.create': 'Record patient vitals',
      'vitals.read': 'View patient vitals',
      'vitals.update': 'Update patient vitals',
      
      // Notes
      'notes.create': 'Create clinical notes',
      'notes.read': 'View clinical notes',
      'notes.update': 'Update clinical notes',
      'notes.delete': 'Delete clinical notes',
      
      // Billing
      'billing.create': 'Create billing records',
      'billing.read': 'View billing information',
      'billing.update': 'Update billing information',
      'billing.delete': 'Delete billing records',
      
      // Insurance
      'insurance.read': 'View insurance information',
      'insurance.update': 'Update insurance information',
      
      // Inventory
      'inventory.create': 'Create inventory items',
      'inventory.read': 'View inventory',
      'inventory.update': 'Update inventory',
      'inventory.delete': 'Delete inventory items',
      
      // Lab equipment
      'lab_equipment.read': 'View lab equipment',
      'lab_equipment.update': 'Update lab equipment status',
      
      // Reports
      'reports.read': 'View reports and analytics',
      'reports.create': 'Create custom reports',
      
      // Audit
      'audit.read': 'View audit logs',
      
      // System
      'system.read': 'View system information',
      'system.update': 'Update system configuration',
      
      // Logs
      'logs.read': 'View system logs',
      
      // Backup
      'backup.read': 'View backup information',
      'backup.create': 'Create system backups',
      
      // Wildcard permission
      '*': 'All permissions (super admin only)'
    };
  }

  // Check if role can be deleted
  async canBeDeleted() {
    if (this.isSystem) {
      return false;
    }

    const User = require('./User');
    const userCount = await User.query()
      .where('roleId', this.id)
      .resultSize();

    return userCount === 0;
  }

  // Get role usage statistics
  async getUsageStats() {
    const User = require('./User');
    const userCount = await User.query()
      .where('roleId', this.id)
      .resultSize();

    const activeUserCount = await User.query()
      .where('roleId', this.id)
      .where('status', 'active')
      .resultSize();

    return {
      totalUsers: userCount,
      activeUsers: activeUserCount,
      inactiveUsers: userCount - activeUserCount
    };
  }
}

module.exports = Role;
