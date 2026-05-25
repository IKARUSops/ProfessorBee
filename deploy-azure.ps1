# Azure Deployment Script for ProfessorBee
# This script deploys your Docker app to Azure App Service using Render PostgreSQL

# ============================================================================
# CONFIGURATION (edit these values)
# ============================================================================

# Azure resource names (must be globally unique for some services)
$RG = "professorbee-rg"
$LOC = "eastus"
$ACR = "professorbeeacr123"  # CHANGE THIS - must be globally unique
$PLAN = "professorbee-plan"
$APP = "professorbee-web-123" # CHANGE THIS - must be globally unique

# Environment variables from .env
$DATABASE_URL = "postgresql://professor_bee_user:Sf9Sw9gJwhp054YMf1g23kr0nTQTrFjD@dpg-d7vjtnlb910c73d3ging-a.singapore-postgres.render.com/professor_bee"
$OPENAI_API_KEY = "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"
$OPENAI_MODEL = "gpt-4o-mini"
$ALLOWED_DEV_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"

# ============================================================================
# 1. CREATE RESOURCE GROUP
# ============================================================================
Write-Host "Step 1: Creating resource group '$RG'..." -ForegroundColor Cyan
az group create --name $RG --location $LOC
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to create resource group"; exit 1 }

# ============================================================================
# 2. CREATE AZURE CONTAINER REGISTRY (ACR)
# ============================================================================
Write-Host "Step 2: Creating Azure Container Registry '$ACR'..." -ForegroundColor Cyan
az acr create --resource-group $RG --name $ACR --sku Basic --admin-enabled true
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to create ACR"; exit 1 }

Write-Host "Logging into ACR..." -ForegroundColor Cyan
az acr login --name $ACR
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to login to ACR"; exit 1 }

# ============================================================================
# 3. PUSH DOCKER IMAGE TO ACR
# ============================================================================
Write-Host "Step 3: Pushing Docker image to ACR..." -ForegroundColor Cyan
$ACR_URL = "$ACR.azurecr.io"

docker tag professorbee:local "$ACR_URL/professorbee:latest"
docker push "$ACR_URL/professorbee:latest"
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to push image"; exit 1 }

# ============================================================================
# 4. CREATE APP SERVICE PLAN
# ============================================================================
Write-Host "Step 4: Creating App Service plan '$PLAN'..." -ForegroundColor Cyan
az appservice plan create --resource-group $RG --name $PLAN --is-linux --sku B1
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to create app service plan"; exit 1 }

# ============================================================================
# 5. CREATE WEB APP
# ============================================================================
Write-Host "Step 5: Creating web app '$APP'..." -ForegroundColor Cyan
az webapp create `
  --resource-group $RG `
  --plan $PLAN `
  --name $APP `
  --deployment-container-image-name "$ACR_URL/professorbee:latest"
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to create web app"; exit 1 }

# ============================================================================
# 6. CONNECT ACR TO APP SERVICE
# ============================================================================
Write-Host "Step 6: Configuring App Service to pull from ACR..." -ForegroundColor Cyan
$ACR_USER = $(az acr credential show --name $ACR --query username -o tsv)
$ACR_PASS = $(az acr credential show --name $ACR --query "passwords[0].value" -o tsv)

az webapp config container set `
  --resource-group $RG `
  --name $APP `
  --container-image-name "$ACR_URL/professorbee:latest" `
  --container-registry-url "https://$ACR_URL" `
  --container-registry-user $ACR_USER `
  --container-registry-password $ACR_PASS
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to configure container"; exit 1 }

# ============================================================================
# 7. SET ENVIRONMENT VARIABLES
# ============================================================================
Write-Host "Step 7: Setting environment variables..." -ForegroundColor Cyan
az webapp config appsettings set `
  --resource-group $RG `
  --name $APP `
  --settings `
    WEBSITES_PORT=3000 `
    NODE_ENV=production `
    DATABASE_URL="$DATABASE_URL" `
    OPENAI_API_KEY="$OPENAI_API_KEY" `
    OPENAI_MODEL="$OPENAI_MODEL" `
    ALLOWED_DEV_ORIGINS="$ALLOWED_DEV_ORIGINS"
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to set app settings"; exit 1 }

# ============================================================================
# 8. RESTART APP SERVICE
# ============================================================================
Write-Host "Step 8: Restarting app..." -ForegroundColor Cyan
az webapp restart --resource-group $RG --name $APP
if ($LASTEXITCODE -ne 0) { Write-Host "Failed to restart app"; exit 1 }

# ============================================================================
# 9. GET LIVE URL
# ============================================================================
Write-Host "Step 9: Retrieving live URL..." -ForegroundColor Cyan
$HOST = $(az webapp show --resource-group $RG --name $APP --query defaultHostName -o tsv)
$LIVE_URL = "https://$HOST"

Write-Host "`n[SUCCESS] Deployment complete!" -ForegroundColor Green
Write-Host "Live URL: $LIVE_URL" -ForegroundColor Green
Write-Host "`nWaiting 30 seconds for app to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# ============================================================================
# 10. TEST HEALTH
# ============================================================================
Write-Host "Testing app health..." -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri $LIVE_URL -UseBasicParsing -TimeoutSec 10
    if ($response.StatusCode -eq 200) {
        Write-Host "[OK] App is healthy!" -ForegroundColor Green
    }
} catch {
    Write-Host "[WARNING] App may still be starting. Check logs:" -ForegroundColor Yellow
    Write-Host "az webapp log tail --resource-group $RG --name $APP" -ForegroundColor Yellow
}

Write-Host "`n[SUMMARY] Deployment Info:" -ForegroundColor Cyan
Write-Host "  Resource Group: $RG"
Write-Host "  Container Registry: $ACR"
Write-Host "  App Service: $APP"
Write-Host "  Live URL: $LIVE_URL"
Write-Host "`n[NEXT STEPS]:"
Write-Host "  1. Open $LIVE_URL in your browser"
Write-Host "  2. Test chat and other features"
Write-Host "  3. View logs: az webapp log tail --resource-group $RG --name $APP"
Write-Host "  4. Stop app when not in use: az webapp stop --resource-group $RG --name $APP"
