# Hospital Management System - Outputs

output "vpc_id" {
  description = "ID of the VPC"
  value       = module.vpc.vpc_id
}

output "vpc_cidr_block" {
  description = "CIDR block of the VPC"
  value       = module.vpc.vpc_cidr_block
}

output "private_subnets" {
  description = "List of IDs of private subnets"
  value       = module.vpc.private_subnets
}

output "public_subnets" {
  description = "List of IDs of public subnets"
  value       = module.vpc.public_subnets
}

output "database_subnets" {
  description = "List of IDs of database subnets"
  value       = module.vpc.database_subnets
}

output "rds_endpoint" {
  description = "RDS instance endpoint"
  value       = aws_db_instance.hms.endpoint
  sensitive   = true
}

output "rds_port" {
  description = "RDS instance port"
  value       = aws_db_instance.hms.port
}

output "rds_database_name" {
  description = "RDS database name"
  value       = aws_db_instance.hms.db_name
}

output "rds_username" {
  description = "RDS master username"
  value       = aws_db_instance.hms.username
  sensitive   = true
}

output "redis_endpoint" {
  description = "Redis cluster endpoint"
  value       = aws_elasticache_replication_group.hms.primary_endpoint_address
  sensitive   = true
}

output "redis_port" {
  description = "Redis cluster port"
  value       = aws_elasticache_replication_group.hms.port
}

output "kafka_bootstrap_brokers" {
  description = "Kafka bootstrap brokers"
  value       = aws_msk_cluster.hms.bootstrap_brokers_tls
  sensitive   = true
}

output "kafka_zookeeper_connect_string" {
  description = "Kafka Zookeeper connect string"
  value       = aws_msk_cluster.hms.zookeeper_connect_string
  sensitive   = true
}

output "alb_dns_name" {
  description = "DNS name of the load balancer"
  value       = aws_lb.hms.dns_name
}

output "alb_zone_id" {
  description = "Zone ID of the load balancer"
  value       = aws_lb.hms.zone_id
}

output "alb_arn" {
  description = "ARN of the load balancer"
  value       = aws_lb.hms.arn
}

output "s3_bucket_name" {
  description = "Name of the S3 bucket"
  value       = aws_s3_bucket.hms_files.bucket
}

output "s3_bucket_arn" {
  description = "ARN of the S3 bucket"
  value       = aws_s3_bucket.hms_files.arn
}

output "kms_key_arn" {
  description = "ARN of the KMS key"
  value       = aws_kms_key.hms.arn
}

output "kms_key_id" {
  description = "ID of the KMS key"
  value       = aws_kms_key.hms.key_id
}

output "ecs_cluster_name" {
  description = "Name of the ECS cluster"
  value       = aws_ecs_cluster.hms.name
}

output "ecs_cluster_arn" {
  description = "ARN of the ECS cluster"
  value       = aws_ecs_cluster.hms.arn
}

output "ecs_task_execution_role_arn" {
  description = "ARN of the ECS task execution role"
  value       = aws_iam_role.ecs_task_execution_role.arn
}

output "ecs_task_role_arn" {
  description = "ARN of the ECS task role"
  value       = aws_iam_role.ecs_task_role.arn
}

output "frontend_target_group_arn" {
  description = "ARN of the frontend target group"
  value       = aws_lb_target_group.frontend.arn
}

output "backend_target_group_arn" {
  description = "ARN of the backend target group"
  value       = aws_lb_target_group.backend.arn
}

output "ssl_certificate_arn" {
  description = "ARN of the SSL certificate"
  value       = aws_acm_certificate.hms.arn
}

output "cloudwatch_log_group_ecs" {
  description = "CloudWatch log group for ECS"
  value       = aws_cloudwatch_log_group.ecs.name
}

output "cloudwatch_log_group_kafka" {
  description = "CloudWatch log group for Kafka"
  value       = aws_cloudwatch_log_group.kafka.name
}

output "security_group_alb_id" {
  description = "ID of the ALB security group"
  value       = aws_security_group.alb.id
}

output "security_group_ecs_tasks_id" {
  description = "ID of the ECS tasks security group"
  value       = aws_security_group.ecs_tasks.id
}

output "security_group_rds_id" {
  description = "ID of the RDS security group"
  value       = aws_security_group.rds.id
}

output "security_group_redis_id" {
  description = "ID of the Redis security group"
  value       = aws_security_group.redis.id
}

output "security_group_kafka_id" {
  description = "ID of the Kafka security group"
  value       = aws_security_group.kafka.id
}

output "rds_parameter_group_name" {
  description = "Name of the RDS parameter group"
  value       = aws_db_parameter_group.hms.name
}

output "rds_subnet_group_name" {
  description = "Name of the RDS subnet group"
  value       = aws_db_subnet_group.hms.name
}

output "elasticache_subnet_group_name" {
  description = "Name of the ElastiCache subnet group"
  value       = aws_elasticache_subnet_group.hms.name
}

output "rds_enhanced_monitoring_role_arn" {
  description = "ARN of the RDS enhanced monitoring role"
  value       = aws_iam_role.rds_enhanced_monitoring.arn
}

output "environment_variables" {
  description = "Environment variables for application deployment"
  value = {
    DATABASE_URL = "postgresql://${aws_db_instance.hms.username}:${var.db_password}@${aws_db_instance.hms.endpoint}:${aws_db_instance.hms.port}/${aws_db_instance.hms.db_name}"
    REDIS_URL = "redis://${aws_elasticache_replication_group.hms.primary_endpoint_address}:${aws_elasticache_replication_group.hms.port}"
    KAFKA_BOOTSTRAP_SERVERS = aws_msk_cluster.hms.bootstrap_brokers_tls
    S3_BUCKET_NAME = aws_s3_bucket.hms_files.bucket
    KMS_KEY_ARN = aws_kms_key.hms.arn
    AWS_REGION = var.aws_region
    ENVIRONMENT = var.environment
  }
  sensitive = true
}

output "deployment_instructions" {
  description = "Instructions for deploying the application"
  value = <<-EOT
    To deploy the Hospital Management System:
    
    1. Update the ECS task definitions with the environment variables from the outputs
    2. Deploy the frontend and backend services to ECS
    3. Configure the ALB target groups to point to the ECS services
    4. Update DNS records to point to the ALB DNS name: ${aws_lb.hms.dns_name}
    5. Configure SSL certificate validation for domain: ${var.domain_name}
    
    Database connection details:
    - Endpoint: ${aws_db_instance.hms.endpoint}
    - Port: ${aws_db_instance.hms.port}
    - Database: ${aws_db_instance.hms.db_name}
    
    Redis connection details:
    - Endpoint: ${aws_elasticache_replication_group.hms.primary_endpoint_address}
    - Port: ${aws_elasticache_replication_group.hms.port}
    
    Kafka connection details:
    - Bootstrap servers: ${aws_msk_cluster.hms.bootstrap_brokers_tls}
    
    S3 bucket for file storage:
    - Bucket name: ${aws_s3_bucket.hms_files.bucket}
    
    Make sure to:
    - Configure proper security groups
    - Set up monitoring and alerting
    - Configure backup and disaster recovery
    - Implement proper logging and audit trails
    - Follow HIPAA compliance requirements
  EOT
}

output "monitoring_endpoints" {
  description = "Monitoring and observability endpoints"
  value = {
    alb_dns_name = aws_lb.hms.dns_name
    cloudwatch_logs = "https://${var.aws_region}.console.aws.amazon.com/cloudwatch/home?region=${var.aws_region}#logsV2:log-groups"
    ecs_console = "https://${var.aws_region}.console.aws.amazon.com/ecs/v2/clusters/${aws_ecs_cluster.hms.name}"
    rds_console = "https://${var.aws_region}.console.aws.amazon.com/rds/home?region=${var.aws_region}#database:id=${aws_db_instance.hms.id}"
  }
}

output "security_checklist" {
  description = "Security checklist for HIPAA compliance"
  value = <<-EOT
    Security Checklist for HIPAA Compliance:
    
    ✓ VPC with private subnets for databases
    ✓ Security groups with least privilege access
    ✓ Encryption at rest (KMS) for all data stores
    ✓ Encryption in transit (TLS) for all communications
    ✓ RDS with encryption and automated backups
    ✓ ElastiCache with encryption and auth tokens
    ✓ MSK with encryption and authentication
    ✓ S3 with encryption and versioning
    ✓ CloudWatch logs with encryption
    ✓ IAM roles with least privilege
    ✓ VPC Flow Logs enabled
    ✓ Container Insights enabled
    ✓ Performance Insights enabled for RDS
    
    Next steps:
    - Configure AWS WAF rules
    - Set up AWS GuardDuty
    - Configure AWS Config rules
    - Set up AWS CloudTrail
    - Implement proper audit logging
    - Configure backup and disaster recovery
    - Set up monitoring and alerting
    - Conduct security assessments
    - Implement access controls and RBAC
    - Configure MFA for all users
    - Set up incident response procedures
  EOT
}
