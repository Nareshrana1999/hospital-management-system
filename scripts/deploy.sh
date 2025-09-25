#!/bin/bash

# Hospital Management System - Production Deployment Script
# This script handles the complete deployment of the HMS to production

set -e  # Exit on any error

# Configuration
ENVIRONMENT=${1:-production}
REGION=${2:-us-east-1}
CLUSTER_NAME="hms-${ENVIRONMENT}-cluster"
SERVICE_NAMES=("hms-auth-service" "hms-patient-service" "hms-frontend" "hms-ai-service")

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi
    
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed"
        exit 1
    fi
    
    log_success "All prerequisites are installed"
}

# Check AWS credentials
check_aws_credentials() {
    log_info "Checking AWS credentials..."
    
    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials are not configured or invalid"
        exit 1
    fi
    
    log_success "AWS credentials are valid"
}

# Get latest image tags from ECR
get_latest_image_tags() {
    log_info "Getting latest image tags from ECR..."
    
    ECR_REGISTRY=$(aws sts get-caller-identity --query Account --output text).dkr.ecr.${REGION}.amazonaws.com
    ECR_REPOSITORY="hms"
    
    # Get the latest image tag for each service
    for service in "${SERVICE_NAMES[@]}"; do
        local service_name=${service#hms-}
        local image_tag=$(aws ecr describe-images \
            --repository-name ${ECR_REPOSITORY}-${service_name} \
            --query 'sort_by(imageDetails,& imagePushedAt)[-1].imageTags[0]' \
            --output text)
        
        if [ "$image_tag" = "None" ]; then
            log_error "No images found for ${ECR_REPOSITORY}-${service_name}"
            exit 1
        fi
        
        log_success "Latest image for ${service_name}: ${image_tag}"
        export ${service_name^^}_IMAGE_TAG=${image_tag}
    done
}

# Update ECS task definitions
update_task_definitions() {
    log_info "Updating ECS task definitions..."
    
    for service in "${SERVICE_NAMES[@]}"; do
        local service_name=${service#hms-}
        local image_tag_var=${service_name^^}_IMAGE_TAG
        local image_tag=${!image_tag_var}
        
        log_info "Updating task definition for ${service}..."
        
        # Get current task definition
        local task_def_arn=$(aws ecs describe-services \
            --cluster ${CLUSTER_NAME} \
            --services ${service} \
            --query 'services[0].taskDefinition' \
            --output text)
        
        # Get task definition details
        aws ecs describe-task-definition \
            --task-definition ${task_def_arn} \
            --query 'taskDefinition' > /tmp/task-def-${service}.json
        
        # Update image URI in task definition
        local image_uri="${ECR_REGISTRY}/${ECR_REPOSITORY}-${service_name}:${image_tag}"
        jq --arg image "$image_uri" '.containerDefinitions[0].image = $image' \
            /tmp/task-def-${service}.json > /tmp/task-def-${service}-updated.json
        
        # Register new task definition
        local new_task_def_arn=$(aws ecs register-task-definition \
            --cli-input-json file:///tmp/task-def-${service}-updated.json \
            --query 'taskDefinition.taskDefinitionArn' \
            --output text)
        
        log_success "New task definition registered: ${new_task_def_arn}"
        
        # Update service to use new task definition
        aws ecs update-service \
            --cluster ${CLUSTER_NAME} \
            --service ${service} \
            --task-definition ${new_task_def_arn} \
            --force-new-deployment > /dev/null
        
        log_success "Service ${service} updated with new task definition"
    done
}

# Wait for deployment to complete
wait_for_deployment() {
    log_info "Waiting for deployment to complete..."
    
    for service in "${SERVICE_NAMES[@]}"; do
        log_info "Waiting for ${service} to stabilize..."
        
        aws ecs wait services-stable \
            --cluster ${CLUSTER_NAME} \
            --services ${service}
        
        log_success "${service} deployment completed"
    done
}

# Run health checks
run_health_checks() {
    log_info "Running health checks..."
    
    # Get ALB DNS name
    local alb_dns=$(aws elbv2 describe-load-balancers \
        --names hms-${ENVIRONMENT}-alb \
        --query 'LoadBalancers[0].DNSName' \
        --output text)
    
    if [ "$alb_dns" = "None" ]; then
        log_error "Could not find ALB DNS name"
        exit 1
    fi
    
    local health_endpoints=(
        "http://${alb_dns}/health"
        "http://${alb_dns}/api/health"
        "http://${alb_dns}/ai/health"
    )
    
    for endpoint in "${health_endpoints[@]}"; do
        log_info "Checking health endpoint: ${endpoint}"
        
        local max_attempts=30
        local attempt=1
        
        while [ $attempt -le $max_attempts ]; do
            if curl -f -s "${endpoint}" > /dev/null; then
                log_success "Health check passed for ${endpoint}"
                break
            else
                log_warning "Health check failed for ${endpoint} (attempt ${attempt}/${max_attempts})"
                sleep 10
                ((attempt++))
            fi
        done
        
        if [ $attempt -gt $max_attempts ]; then
            log_error "Health check failed for ${endpoint} after ${max_attempts} attempts"
            exit 1
        fi
    done
}

# Run smoke tests
run_smoke_tests() {
    log_info "Running smoke tests..."
    
    # Get ALB DNS name
    local alb_dns=$(aws elbv2 describe-load-balancers \
        --names hms-${ENVIRONMENT}-alb \
        --query 'LoadBalancers[0].DNSName' \
        --output text)
    
    # Test authentication endpoint
    log_info "Testing authentication endpoint..."
    local auth_response=$(curl -s -o /dev/null -w "%{http_code}" "http://${alb_dns}/api/auth/health")
    if [ "$auth_response" != "200" ]; then
        log_error "Authentication service smoke test failed"
        exit 1
    fi
    
    # Test patient service endpoint
    log_info "Testing patient service endpoint..."
    local patient_response=$(curl -s -o /dev/null -w "%{http_code}" "http://${alb_dns}/api/patients/health")
    if [ "$patient_response" != "200" ]; then
        log_error "Patient service smoke test failed"
        exit 1
    fi
    
    # Test AI service endpoint
    log_info "Testing AI service endpoint..."
    local ai_response=$(curl -s -o /dev/null -w "%{http_code}" "http://${alb_dns}/ai/health")
    if [ "$ai_response" != "200" ]; then
        log_error "AI service smoke test failed"
        exit 1
    fi
    
    log_success "All smoke tests passed"
}

# Update DNS records
update_dns() {
    log_info "Updating DNS records..."
    
    # Get ALB DNS name
    local alb_dns=$(aws elbv2 describe-load-balancers \
        --names hms-${ENVIRONMENT}-alb \
        --query 'LoadBalancers[0].DNSName' \
        --output text)
    
    # Get ALB hosted zone ID
    local alb_zone_id=$(aws elbv2 describe-load-balancers \
        --names hms-${ENVIRONMENT}-alb \
        --query 'LoadBalancers[0].CanonicalHostedZoneId' \
        --output text)
    
    # Update Route53 records
    local domain_name="hms.example.com"
    local api_domain="api.hms.example.com"
    
    # Update main domain
    aws route53 change-resource-record-sets \
        --hosted-zone-id Z1234567890 \
        --change-batch '{
            "Changes": [{
                "Action": "UPSERT",
                "ResourceRecordSet": {
                    "Name": "'${domain_name}'",
                    "Type": "A",
                    "AliasTarget": {
                        "DNSName": "'${alb_dns}'",
                        "EvaluateTargetHealth": false,
                        "HostedZoneId": "'${alb_zone_id}'"
                    }
                }
            }]
        }' > /dev/null
    
    # Update API domain
    aws route53 change-resource-record-sets \
        --hosted-zone-id Z1234567890 \
        --change-batch '{
            "Changes": [{
                "Action": "UPSERT",
                "ResourceRecordSet": {
                    "Name": "'${api_domain}'",
                    "Type": "A",
                    "AliasTarget": {
                        "DNSName": "'${alb_dns}'",
                        "EvaluateTargetHealth": false,
                        "HostedZoneId": "'${alb_zone_id}'"
                    }
                }
            }]
        }' > /dev/null
    
    log_success "DNS records updated"
}

# Send deployment notification
send_notification() {
    log_info "Sending deployment notification..."
    
    local status=$1
    local message="HMS deployment to ${ENVIRONMENT} ${status}"
    
    # Send Slack notification
    if [ -n "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"${message}\"}" \
            "$SLACK_WEBHOOK_URL"
    fi
    
    # Send email notification
    if [ -n "$NOTIFICATION_EMAIL" ]; then
        echo "${message}" | mail -s "HMS Deployment ${status}" "$NOTIFICATION_EMAIL"
    fi
    
    log_success "Notification sent"
}

# Rollback deployment
rollback_deployment() {
    log_error "Deployment failed. Initiating rollback..."
    
    for service in "${SERVICE_NAMES[@]}"; do
        log_info "Rolling back ${service}..."
        
        # Get previous task definition
        local task_def_arn=$(aws ecs describe-services \
            --cluster ${CLUSTER_NAME} \
            --services ${service} \
            --query 'services[0].deployments[?status==`PRIMARY`].taskDefinition' \
            --output text)
        
        # Get the previous task definition
        local prev_task_def_arn=$(aws ecs describe-task-definition \
            --task-definition ${task_def_arn} \
            --query 'taskDefinition.revision' \
            --output text)
        
        if [ "$prev_task_def_arn" -gt 1 ]; then
            local rollback_task_def="${service}:$((prev_task_def_arn - 1))"
            
            aws ecs update-service \
                --cluster ${CLUSTER_NAME} \
                --service ${service} \
                --task-definition ${rollback_task_def} \
                --force-new-deployment > /dev/null
            
            log_success "${service} rolled back to previous version"
        else
            log_warning "No previous version available for ${service}"
        fi
    done
    
    send_notification "FAILED - Rolled back"
    exit 1
}

# Cleanup old task definitions
cleanup_old_task_definitions() {
    log_info "Cleaning up old task definitions..."
    
    for service in "${SERVICE_NAMES[@]}"; do
        local service_name=${service#hms-}
        
        # Get all task definitions for this service
        local task_defs=$(aws ecs list-task-definitions \
            --family-prefix ${service} \
            --status ACTIVE \
            --query 'taskDefinitionArns' \
            --output text)
        
        # Keep only the latest 5 task definitions
        local count=0
        for task_def in $task_defs; do
            if [ $count -ge 5 ]; then
                log_info "Deregistering old task definition: ${task_def}"
                aws ecs deregister-task-definition \
                    --task-definition ${task_def} > /dev/null
            fi
            ((count++))
        done
    done
    
    log_success "Old task definitions cleaned up"
}

# Main deployment function
main() {
    log_info "Starting HMS deployment to ${ENVIRONMENT} environment..."
    
    # Set up error handling
    trap rollback_deployment ERR
    
    # Execute deployment steps
    check_prerequisites
    check_aws_credentials
    get_latest_image_tags
    update_task_definitions
    wait_for_deployment
    run_health_checks
    run_smoke_tests
    update_dns
    cleanup_old_task_definitions
    
    log_success "Deployment completed successfully!"
    send_notification "SUCCESS"
    
    # Display deployment summary
    echo ""
    log_info "Deployment Summary:"
    echo "  Environment: ${ENVIRONMENT}"
    echo "  Region: ${REGION}"
    echo "  Cluster: ${CLUSTER_NAME}"
    echo "  Services deployed: ${#SERVICE_NAMES[@]}"
    echo "  Timestamp: $(date)"
    echo ""
}

# Run main function
main "$@"
