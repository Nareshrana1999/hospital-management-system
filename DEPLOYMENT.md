# Deployment Guide

This guide covers deploying the AI-Powered Healthcare Platform using Docker and Docker Compose.

## Prerequisites

- Docker (version 20.10 or higher)
- Docker Compose (version 2.0 or higher)
- At least 4GB RAM available
- 10GB free disk space

## Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-healthcare-platform
   ```

2. **Set up environment variables**
   ```bash
   # Copy environment files
   cp backend/env.example backend/.env
   cp frontend/.env.example frontend/.env
   
   # Edit the environment files with your configuration
   nano backend/.env
   nano frontend/.env
   ```

3. **Build and start the services**
   ```bash
   docker-compose up -d
   ```

4. **Verify deployment**
   ```bash
   # Check service status
   docker-compose ps
   
   # View logs
   docker-compose logs -f
   ```

## Environment Configuration

### Backend Environment Variables

Create `backend/.env` with the following variables:

```env
# Database
MONGODB_URI=mongodb://admin:password123@mongodb:27017/healthcare?authSource=admin

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h

# Server
PORT=5000
NODE_ENV=production

# Frontend
FRONTEND_URL=http://localhost:3000

# AI/ML Service
AI_SERVICE_URL=http://ai-service:8000

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
```

### Frontend Environment Variables

Create `frontend/.env` with the following variables:

```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_AI_SERVICE_URL=http://localhost:8000
```

## Production Deployment

### 1. SSL/TLS Configuration

For production deployment, configure SSL certificates:

```bash
# Create SSL directory
mkdir -p docker/ssl

# Copy your SSL certificates
cp your-cert.pem docker/ssl/
cp your-key.pem docker/ssl/
```

Update `docker/nginx.conf` to include SSL configuration.

### 2. Database Security

Change default MongoDB credentials:

```bash
# Update docker-compose.yml
environment:
  MONGO_INITDB_ROOT_USERNAME: your-secure-username
  MONGO_INITDB_ROOT_PASSWORD: your-secure-password
```

### 3. Environment Security

- Change all default passwords and secrets
- Use strong JWT secrets (32+ characters)
- Enable MongoDB authentication
- Configure firewall rules
- Use environment-specific configurations

### 4. Monitoring and Logging

Enable monitoring:

```bash
# Add monitoring services to docker-compose.yml
services:
  prometheus:
    image: prom/prometheus
    # ... configuration

  grafana:
    image: grafana/grafana
    # ... configuration
```

## Scaling

### Horizontal Scaling

Scale individual services:

```bash
# Scale backend services
docker-compose up -d --scale backend=3

# Scale AI service
docker-compose up -d --scale ai-service=2
```

### Load Balancing

Update nginx configuration for load balancing:

```nginx
upstream backend {
    server backend_1:5000;
    server backend_2:5000;
    server backend_3:5000;
}
```

## Backup and Recovery

### Database Backup

```bash
# Create backup
docker exec healthcare-mongodb mongodump --out /backup

# Copy backup from container
docker cp healthcare-mongodb:/backup ./mongodb-backup
```

### Restore Database

```bash
# Copy backup to container
docker cp ./mongodb-backup healthcare-mongodb:/restore

# Restore database
docker exec healthcare-mongodb mongorestore /restore
```

## Troubleshooting

### Common Issues

1. **Port conflicts**
   ```bash
   # Check port usage
   netstat -tulpn | grep :3000
   
   # Change ports in docker-compose.yml
   ```

2. **Memory issues**
   ```bash
   # Check memory usage
   docker stats
   
   # Increase memory limits
   deploy:
     resources:
       limits:
         memory: 2G
   ```

3. **Database connection issues**
   ```bash
   # Check MongoDB logs
   docker-compose logs mongodb
   
   # Test connection
   docker exec healthcare-mongodb mongo --eval "db.adminCommand('ismaster')"
   ```

### Logs

View service logs:

```bash
# All services
docker-compose logs

# Specific service
docker-compose logs backend
docker-compose logs frontend
docker-compose logs ai-service
docker-compose logs mongodb
```

### Health Checks

Check service health:

```bash
# Backend health
curl http://localhost:5000/health

# AI service health
curl http://localhost:8000/health

# Frontend
curl http://localhost:3000
```

## Maintenance

### Updates

1. **Pull latest changes**
   ```bash
   git pull origin main
   ```

2. **Rebuild and restart**
   ```bash
   docker-compose down
   docker-compose build --no-cache
   docker-compose up -d
   ```

### Cleanup

```bash
# Remove unused containers and images
docker system prune -a

# Remove volumes (WARNING: This will delete data)
docker-compose down -v
```

## Security Considerations

1. **Network Security**
   - Use private networks for internal communication
   - Implement proper firewall rules
   - Use VPN for remote access

2. **Data Security**
   - Encrypt sensitive data at rest
   - Use secure communication protocols
   - Implement proper access controls

3. **Application Security**
   - Regular security updates
   - Input validation and sanitization
   - Rate limiting and DDoS protection

## Performance Optimization

1. **Database Optimization**
   - Create appropriate indexes
   - Optimize queries
   - Use connection pooling

2. **Caching**
   - Implement Redis for session storage
   - Use CDN for static assets
   - Enable browser caching

3. **Monitoring**
   - Set up performance monitoring
   - Monitor resource usage
   - Implement alerting
