# Hospital Management System (HMS) - Complete A-Z Implementation

A comprehensive, production-ready Hospital Management System designed for mid-sized hospitals with full HIPAA compliance, real-time data processing, and advanced AI/ML capabilities for patient care optimization.

## 🏥 System Overview

This Hospital Management System provides a complete digital transformation solution for healthcare facilities, featuring:

- **Complete Patient Lifecycle Management**: Registration → Appointment → Consultation → Diagnostics → Pharmacy → Billing → Discharge
- **Real-Time Data Processing**: Live patient vitals, alerts, and system monitoring
- **AI-Powered Insights**: Predictive analytics for readmission risk, resource optimization, and clinical decision support
- **HIPAA-Compliant Security**: End-to-end encryption, audit logging, and role-based access control
- **Comprehensive Admin Controls**: Full administrative oversight of all hospital operations
- **Scalable Microservices Architecture**: Cloud-native design with container orchestration

## ✨ Key Features

### 🔐 Security & Compliance
- **HIPAA-Compliant**: Full compliance with healthcare data protection standards
- **OIDC/OAuth2 Authentication**: Enterprise-grade identity management with MFA
- **Role-Based Access Control (RBAC)**: Granular permissions for different user types
- **Audit Logging**: Complete audit trail of all system activities
- **Data Encryption**: AES-256 encryption at rest and TLS 1.3 in transit
- **Field-Level Encryption**: Sensitive data protection (SSN, medical records)

### 👥 User Management
- **Multi-Role Support**: Admin, Doctor, Nurse, Lab Technician, Pharmacist, Receptionist, Billing Specialist
- **User Registration**: Admin-controlled user creation and management
- **Session Management**: Secure session handling with Redis
- **Password Policies**: Configurable password requirements and rotation
- **Account Lockout**: Protection against brute force attacks

### 🏥 Patient Management
- **Complete EHR/EMR**: Electronic Health Records with structured data
- **Patient Registration**: Comprehensive patient onboarding with duplicate detection
- **Medical History**: Complete medical history tracking
- **Risk Assessment**: AI-powered readmission risk calculation
- **Patient Portal**: Self-service patient access to records and appointments

### 📅 Appointment & Scheduling
- **Real-Time Scheduling**: Live availability and booking system
- **Multi-Location Support**: Support for multiple hospital locations
- **SMS/Email Reminders**: Automated appointment reminders
- **Walk-in Queue Management**: Emergency and walk-in patient handling
- **Rescheduling**: Flexible appointment modification

### 🧪 Clinical Workflows
- **Lab Management**: Complete laboratory workflow from order to result
- **Pharmacy Integration**: Prescription management and inventory tracking
- **Order Management**: Medical orders with status tracking
- **Vital Signs**: Real-time vital signs monitoring and alerts
- **Clinical Notes**: Structured SOAP notes with version control

### 💰 Billing & Insurance
- **Comprehensive Billing**: Itemized billing with CPT/ICD10 codes
- **Insurance Claims**: Automated insurance claim processing
- **Payment Processing**: Multiple payment methods and gateways
- **Financial Reporting**: Revenue and billing analytics

### 📊 Real-Time Analytics
- **Live Dashboards**: Real-time hospital metrics and KPIs
- **Patient Statistics**: Comprehensive patient analytics
- **Resource Utilization**: Bed occupancy, staff scheduling, equipment usage
- **Predictive Analytics**: AI-powered insights for operational optimization

### 🔧 Admin Controls
- **Complete System Control**: Full administrative oversight
- **User Management**: Create, modify, and deactivate user accounts
- **System Configuration**: Hospital settings and preferences
- **Activity Monitoring**: Real-time system activity tracking
- **Backup & Recovery**: Automated backup and disaster recovery

## 🏗️ Architecture

### Microservices Design
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Gateway   │    │   Auth Service  │
│   (React)       │◄──►│   (Nginx)       │◄──►│   (Node.js)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                ┌───────────────┼───────────────┐
                │               │               │
        ┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼─────┐
        │   Patient    │ │   Doctor    │ │   Billing │
        │   Service    │ │   Service   │ │   Service │
        └──────────────┘ └─────────────┘ └───────────┘
                │               │               │
        ┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼─────┐
        │   Lab        │ │   Pharmacy  │ │   AI/ML   │
        │   Service    │ │   Service   │ │   Service │
        └──────────────┘ └─────────────┘ └───────────┘
```

### Technology Stack

#### Backend Services
- **Node.js/Express.js**: RESTful API services
- **Python/Flask**: AI/ML service for predictive analytics
- **PostgreSQL**: Primary relational database
- **Redis**: Caching and session storage
- **Apache Kafka**: Real-time data streaming
- **Elasticsearch**: Search and analytics engine

#### Frontend
- **React.js**: Modern UI framework
- **Material-UI**: Professional healthcare UI components
- **Socket.io**: Real-time data updates
- **Recharts**: Data visualization and analytics
- **Context API**: State management

#### Infrastructure
- **Docker**: Containerization
- **Kubernetes**: Container orchestration
- **AWS**: Cloud infrastructure
- **Terraform**: Infrastructure as Code
- **Nginx**: Reverse proxy and load balancing

#### Monitoring & Observability
- **Prometheus**: Metrics collection
- **Grafana**: Metrics visualization
- **ELK Stack**: Log aggregation and analysis
- **Jaeger**: Distributed tracing
- **AWS CloudWatch**: Cloud monitoring

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js (v18 or higher)
- Python (v3.9 or higher)
- AWS CLI (for cloud deployment)
- Terraform (for infrastructure)

### Local Development Setup

1. **Clone the repository**:
```bash
git clone <repository-url>
cd hospital-management-system
```

2. **Set up environment variables**:
```bash
# Copy example environment files
cp services/auth-service/.env.example services/auth-service/.env
cp services/patient-service/.env.example services/patient-service/.env
cp frontend/.env.example frontend/.env
cp ai-service/.env.example ai-service/.env

# Update with your configuration
```

3. **Start the development environment**:
```bash
# Start all services
docker-compose up -d

# Or start individual services
docker-compose up -d postgres redis kafka
npm run dev:auth
npm run dev:patient
npm run dev:frontend
npm run dev:ai
```

4. **Access the application**:
- **Frontend**: http://localhost:3000
- **Auth Service**: http://localhost:3001
- **Patient Service**: http://localhost:3002
- **AI Service**: http://localhost:5000
- **API Gateway**: http://localhost:8080

### Production Deployment

#### AWS Infrastructure Setup

1. **Configure AWS credentials**:
```bash
aws configure
```

2. **Deploy infrastructure**:
```bash
cd terraform
terraform init
terraform plan -var-file="terraform.tfvars"
terraform apply
```

3. **Deploy application**:
```bash
# Build and push Docker images
./scripts/build-images.sh

# Deploy to ECS
./scripts/deploy.sh production
```

#### CI/CD Pipeline

The system includes a comprehensive CI/CD pipeline with:
- **Automated Testing**: Unit, integration, and end-to-end tests
- **Security Scanning**: SAST, DAST, and dependency scanning
- **Infrastructure Validation**: Terraform plan validation
- **Multi-Environment Deployment**: Staging and production environments
- **Rollback Capabilities**: Automated rollback on deployment failures

## 📁 Project Structure

```
hospital-management-system/
├── services/                    # Microservices
│   ├── auth-service/           # Authentication & Authorization
│   │   ├── src/
│   │   │   ├── models/         # User, Role, Session models
│   │   │   ├── routes/         # Auth API endpoints
│   │   │   ├── middleware/     # Auth middleware
│   │   │   └── config/         # Configuration
│   │   └── Dockerfile
│   ├── patient-service/        # Patient Management
│   │   ├── src/
│   │   │   ├── models/         # Patient, Medical Record models
│   │   │   ├── routes/         # Patient API endpoints
│   │   │   └── services/       # Business logic
│   │   └── Dockerfile
│   └── ai-service/             # AI/ML Service
│       ├── app.py              # Flask application
│       ├── models/             # ML models
│       └── Dockerfile
├── frontend/                   # React Frontend
│   ├── src/
│   │   ├── pages/              # Page components
│   │   │   ├── Admin/          # Admin dashboard
│   │   │   ├── Dashboard/      # Main dashboard
│   │   │   └── Auth/           # Authentication pages
│   │   ├── components/         # Reusable components
│   │   ├── contexts/           # React contexts
│   │   └── services/           # API services
│   └── Dockerfile
├── terraform/                  # Infrastructure as Code
│   ├── main.tf                 # Main infrastructure
│   ├── variables.tf            # Variable definitions
│   └── outputs.tf              # Output definitions
├── docker/                     # Docker configurations
│   ├── nginx/                  # Nginx configuration
│   ├── postgres/               # PostgreSQL setup
│   └── redis/                  # Redis configuration
├── scripts/                    # Deployment scripts
│   ├── deploy.sh               # Production deployment
│   ├── build-images.sh         # Docker image building
│   └── backup.sh               # Backup scripts
├── tests/                      # Test suites
│   ├── unit/                   # Unit tests
│   ├── integration/            # Integration tests
│   └── load/                   # Load tests
├── .github/                    # CI/CD workflows
│   └── workflows/
│       └── ci-cd.yml           # Main CI/CD pipeline
├── docker-compose.yml          # Development environment
├── docker-compose.prod.yml     # Production environment
└── README.md
```

## 🔧 Configuration

### Environment Variables

#### Auth Service
```bash
NODE_ENV=production
PORT=3001
DB_HOST=postgres
DB_NAME=hms_auth
JWT_SECRET=your-jwt-secret
SESSION_SECRET=your-session-secret
OIDC_ENABLED=true
OIDC_CLIENT_ID=your-client-id
MFA_ENABLED=true
```

#### Patient Service
```bash
NODE_ENV=production
PORT=3002
DB_HOST=postgres
DB_NAME=hms_patient
REDIS_HOST=redis
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
S3_BUCKET_NAME=your-s3-bucket
```

#### Frontend
```bash
REACT_APP_API_URL=https://api.hms.example.com
REACT_APP_WS_URL=wss://api.hms.example.com
REACT_APP_ENVIRONMENT=production
```

### Database Configuration

The system uses PostgreSQL with the following databases:
- `hms_auth`: Authentication and user management
- `hms_patient`: Patient records and medical data
- `hms_billing`: Billing and financial data
- `hms_audit`: Audit logs and compliance data

## 📊 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration (admin only)
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Token refresh
- `POST /api/auth/mfa/enable` - Enable MFA
- `POST /api/auth/mfa/verify` - Verify MFA token

### Patient Management Endpoints
- `GET /api/patients` - List patients with pagination
- `POST /api/patients` - Create new patient
- `GET /api/patients/:id` - Get patient details
- `PUT /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient
- `POST /api/patients/:id/risk-assessment` - Calculate risk

### Admin Endpoints
- `GET /api/admin/dashboard` - Admin dashboard statistics
- `GET /api/admin/users` - List all users
- `POST /api/admin/users` - Create new user
- `GET /api/admin/activity-logs` - Audit logs
- `GET /api/admin/reports` - System reports

## 🔒 Security Features

### HIPAA Compliance
- **Data Encryption**: All PHI encrypted at rest and in transit
- **Access Controls**: Role-based access with least privilege
- **Audit Logging**: Complete audit trail of all data access
- **Data Retention**: Configurable retention policies
- **Breach Notification**: Automated incident response

### Authentication & Authorization
- **Multi-Factor Authentication**: TOTP and SMS-based MFA
- **OIDC Integration**: Enterprise identity provider support
- **Session Management**: Secure session handling
- **Password Policies**: Configurable password requirements
- **Account Lockout**: Protection against brute force

### Network Security
- **VPC Isolation**: Private network segmentation
- **WAF Protection**: Web Application Firewall
- **DDoS Protection**: AWS Shield integration
- **SSL/TLS**: End-to-end encryption
- **Security Groups**: Network access controls

## 📈 Monitoring & Observability

### Metrics Collection
- **Application Metrics**: Response times, error rates, throughput
- **Infrastructure Metrics**: CPU, memory, disk, network
- **Business Metrics**: Patient counts, appointment rates, revenue
- **Custom Metrics**: Risk scores, alert frequencies

### Logging
- **Structured Logging**: JSON-formatted logs
- **Centralized Logging**: ELK stack integration
- **Log Retention**: Configurable retention policies
- **Log Analysis**: Automated log analysis and alerting

### Alerting
- **System Alerts**: Infrastructure and application alerts
- **Business Alerts**: Patient risk alerts, capacity warnings
- **Security Alerts**: Unauthorized access, suspicious activity
- **Compliance Alerts**: Audit failures, policy violations

## 🧪 Testing

### Test Coverage
- **Unit Tests**: >90% code coverage
- **Integration Tests**: API and database integration
- **End-to-End Tests**: Complete user workflows
- **Load Tests**: Performance under high load
- **Security Tests**: Penetration testing and vulnerability scanning

### Test Execution
```bash
# Run all tests
npm run test

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:load

# Run with coverage
npm run test:coverage
```

## 🚀 Deployment

### Development Environment
```bash
# Start development environment
docker-compose up -d

# Run migrations
npm run migrate

# Seed test data
npm run seed
```

### Staging Environment
```bash
# Deploy to staging
./scripts/deploy.sh staging

# Run smoke tests
npm run test:smoke
```

### Production Environment
```bash
# Deploy to production
./scripts/deploy.sh production

# Verify deployment
./scripts/health-check.sh
```

## 📚 Documentation

- **API Documentation**: Available at `/api/docs`
- **Admin Guide**: Complete admin user guide
- **Deployment Guide**: Step-by-step deployment instructions
- **Security Guide**: Security best practices and compliance
- **User Manuals**: Role-specific user documentation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow the existing code style
- Write comprehensive tests
- Update documentation
- Ensure HIPAA compliance
- Follow security best practices

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- **Documentation**: Check the comprehensive documentation
- **Issues**: Create an issue on GitHub
- **Security**: Report security issues privately
- **Email**: support@hms.example.com

## 🏆 Acknowledgments

- Healthcare industry best practices
- HIPAA compliance guidelines
- Open source community contributions
- Medical professionals and domain experts

---

**Built with ❤️ for the healthcare community**