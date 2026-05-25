Azure Deployment Runbook

Purpose
- This file captures the repeatable steps I used to deploy the project to Azure App Service with a Docker image in Azure Container Registry.
- It also records the region-policy discovery flow for Azure for Students subscriptions.

Important
- Do not store secrets in this file.
- Use placeholders for `DATABASE_URL`, `OPENAI_API_KEY`, and any other credentials.
- If a key was copied into notes by mistake, rotate it before reuse.

1. Install Azure CLI
```powershell
winget install Microsoft.AzureCLI
az --version
az login
```

2. Check the Azure region policy
The subscription is restricted by the policy `Allowed resource deployment regions`.

```powershell
$policyId = '/providers/Microsoft.Authorization/policyDefinitions/b86dabb9-b578-4d7b-b842-3b45e95769a1'
az policy assignment list --query "[?policyDefinitionId=='$policyId'].{name:name,id:id,params:parameters}" -o json
```

Allowed locations discovered for this subscription:
- `eastasia`
- `uaenorth`
- `southeastasia`
- `indonesiacentral`
- `koreacentral`

3. Register required Azure providers
```powershell
az provider register --namespace Microsoft.ContainerRegistry
az provider register --namespace Microsoft.Web
```

Wait until registration finishes:
```powershell
while ((az provider show -n Microsoft.ContainerRegistry --query registrationState -o tsv) -ne "Registered") {
  Write-Host "Waiting for Microsoft.ContainerRegistry to register..."
  Start-Sleep -Seconds 5
}

while ((az provider show -n Microsoft.Web --query registrationState -o tsv) -ne "Registered") {
  Write-Host "Waiting for Microsoft.Web to register..."
  Start-Sleep -Seconds 5
}
```

4. Create a region-specific resource group
Use one of the allowed regions from step 2.

```powershell
$RG = "professorbee-rg-sea"
$LOC = "southeastasia"

az group create --name $RG --location $LOC
```

Note:
- A resource group can only live in one region.
- If the group already exists in another region, create a new one instead of reusing it.

5. Create Azure Container Registry
Choose a globally unique registry name.

```powershell
$ACR = "professorbeeacromar123"

az acr create --resource-group $RG --name $ACR --sku Basic --admin-enabled true --location $LOC
az acr login --name $ACR
```

6. Build and push the Docker image
This assumes the local image is already built as `professorbee:local`.

```powershell
docker tag professorbee:local "$ACR.azurecr.io/professorbee:latest"
docker push "$ACR.azurecr.io/professorbee:latest"
```

7. Create the App Service plan and web app
```powershell
$PLAN = "professorbee-plan"
$APP = "professorbee-web-omar123"

az appservice plan create --resource-group $RG --name $PLAN --is-linux --sku B1 --location $LOC
az webapp create --resource-group $RG --plan $PLAN --name $APP --deployment-container-image-name "$ACR.azurecr.io/professorbee:latest"
```

8. Configure ACR pull credentials for the web app
```powershell
$ACR_USER = $(az acr credential show --name $ACR --query username -o tsv)
$ACR_PASS = $(az acr credential show --name $ACR --query "passwords[0].value" -o tsv)

az webapp config container set `
  --resource-group $RG `
  --name $APP `
  --container-image-name "$ACR.azurecr.io/professorbee:latest" `
  --container-registry-url "https://$ACR.azurecr.io" `
  --container-registry-user $ACR_USER `
  --container-registry-password $ACR_PASS
```

9. Set environment variables
Use the current Render PostgreSQL connection string here.

```powershell
az webapp config appsettings set `
  --resource-group $RG `
  --name $APP `
  --settings `
    WEBSITES_PORT=3000 `
    NODE_ENV=production `
    DATABASE_URL="<render-postgres-url>" `
    OPENAI_API_KEY="<openai-key>" `
    OPENAI_MODEL="gpt-4o-mini" `
    ALLOWED_DEV_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
```

10. Restart and verify the deployment
```powershell
az webapp restart --resource-group $RG --name $APP
az webapp show --resource-group $RG --name $APP --query defaultHostName -o tsv
```

11. Smoke test
```powershell
Invoke-WebRequest "https://<your-app-name>.azurewebsites.net" -UseBasicParsing
```

12. If the app fails to start
```powershell
az webapp log config --resource-group $RG --name $APP --docker-container-logging filesystem
az webapp log tail --resource-group $RG --name $APP
```

13. Prisma migration for Render PostgreSQL
Run this locally after setting `DATABASE_URL` to the Render value.

```powershell
$env:DATABASE_URL = "<render-postgres-url>"
npx prisma migrate deploy
```

Quick reference
- Allowed Azure regions for this subscription: `eastasia`, `uaenorth`, `southeastasia`, `indonesiacentral`, `koreacentral`
- Resource group used in this deployment: `professorbee-rg-sea`
- Registry used in this deployment: `professorbeeacromar123`
- App Service used in this deployment: `professorbee-web-omar123`


PS C:\professor-bee-demo\ProfessorBee> $RG="professorbee-rg-sea"
PS C:\professor-bee-demo\ProfessorBee> $ACR="professorbeeacromar123"
PS C:\professor-bee-demo\ProfessorBee> $APP="professorbee-web-omar123"
PS C:\professor-bee-demo\ProfessorBee> 
PS C:\professor-bee-demo\ProfessorBee> # Get ACR admin credentials
PS C:\professor-bee-demo\ProfessorBee> $ACR_USER=$(az acr credential show --name $ACR --query username -o tsv)
PS C:\professor-bee-demo\ProfessorBee> $ACR_PASS=$(az acr credential show --name $ACR --query "passwords[0].value" -o tsv)
PS C:\professor-bee-demo\ProfessorBee> 
PS C:\professor-bee-demo\ProfessorBee> # Point the web app at the ACR image and provide pull credentials
PS C:\professor-bee-demo\ProfessorBee> az webapp config container set `
>>   --resource-group $RG `
>>   --name $APP `
>>   --container-image-name "$ACR.azurecr.io/professorbee:latest" `
>>   --container-registry-url "https://$ACR.azurecr.io" `
>>   --container-registry-user $ACR_USER `
>>   --container-registry-password $ACR_PASS
[
  {
    "name": "WEBSITES_ENABLE_APP_SERVICE_STORAGE",
    "slotSetting": false,
    "value": "false"
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_URL",
    "slotSetting": false,
    "value": "https://professorbeeacromar123.azurecr.io"
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_USERNAME",
    "slotSetting": false,
    "value": "professorbeeacromar123"
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_PASSWORD",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "DOCKER_CUSTOM_IMAGE_NAME",
    "value": "DOCKER|professorbeeacromar123.azurecr.io/professorbee:latest"
  }
]
PS C:\professor-bee-demo\ProfessorBee> az webapp config appsettings set `
>>   --resource-group $RG `
>>   --name $APP `
>>   --settings `
>>     WEBSITES_PORT=3000 `
>>     NODE_ENV=production `
>>     DATABASE_URL="postgresql://professor_bee_user:Sf9Sw9gJwhp054YMf1g23kr0nTQTrFjD@dpg-d7vjtnlb910c73d3ging-a.singapore-postgres.render.com/professor_beeE" `
>>     OPENAI_API_KEY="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" `
>>     OPENAI_MODEL="gpt-4o-mini" `
>>     ALLOWED_DEV_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
[
  {
    "name": "WEBSITES_ENABLE_APP_SERVICE_STORAGE",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_URL",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_USERNAME",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "DOCKER_REGISTRY_SERVER_PASSWORD",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "WEBSITES_PORT",
    "slotSetting": false,                                                                                         
    "value": null                                                                                                 
  },                                                                                                              
  {                                                                                                               
    "name": "NODE_ENV",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "DATABASE_URL",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "OPENAI_API_KEY",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "OPENAI_MODEL",
    "slotSetting": false,
    "value": null
  },
  {
    "name": "ALLOWED_DEV_ORIGINS",
    "slotSetting": false,
    "value": null
  }
]
PS C:\professor-bee-demo\ProfessorBee> az webapp restart --resource-group $RG --name $APP
PS C:\professor-bee-demo\ProfessorBee> az webapp show --resource-group $RG --name $APP --query defaultHostName -o tsv
professorbee-web-omar123.azurewebsites.net
PS C:\professor-bee-demo\ProfessorBee> Invoke-WebRequest "https://professorbee-web-omar123.azurewebsites.net" -UseBasicParsing


StatusCode        : 200
StatusDescription : OK
Content           : <!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><meta name="viewport" 
                    content="width=device-width, initial-scale=1"/><link rel="preload" 
                    href="/_next/static/media/797e433ab948586e-s.p.0.q-...
RawContent        : HTTP/1.1 200 OK
                    Content-Length: 74019
                    Cache-Control: s-maxage=31536000
                    Content-Type: text/html; charset=utf-8
                    Date: Tue, 12 May 2026 09:44:28 GMT
                    ETag: "4s1oy8pj3u1l2u"
                    Set-Cookie: ARRAffinity=e...
Forms             : 
Headers           : {[Content-Length, 74019], [Cache-Control, s-maxage=31536000], [Content-Type, text/html; 
                    charset=utf-8], [Date, Tue, 12 May 2026 09:44:28 GMT]...}
Images            : {}
InputFields       : {@{outerHTML=<input data-slot="input" class="file:text-foreground selection:bg-primary 
                    selection:text-primary-foreground dark:bg-input/30 border-input flex h-9 w-full min-w-0 
                    rounded-md px-3 py-1 shadow-xs transition-[color,box-shadow] outline-none file:inline-flex 
                    file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium 
                    disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm 
                    focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 
                    dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex-1 border-0 
                    bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm 
                    placeholder:text-muted-foreground/50 input-placeholder-gradient" placeholder="What is 
                    AIRELab&#x27;s mission?" maxLength="2000" value=""/>; tagName=INPUT; data-slot=input; 
                    class=file:text-foreground selection:bg-primary selection:text-primary-foreground 
                    dark:bg-input/30 border-input flex h-9 w-full min-w-0 rounded-md px-3 py-1 shadow-xs 
                    transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 
                    file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none 
                    disabled:cursor-not-allowed disabled:opacity-50 md:text-sm focus-visible:border-ring 
                    focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 
                    dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex-1 border-0 
                    bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm 
                    placeholder:text-muted-foreground/50 input-placeholder-gradient; placeholder=What is 
                    AIRELab&#x27;s mission?; maxLength=2000; value=}}
Links             : {@{outerHTML=<a href="#main-content" class="skip-to-content">Skip to main content</a>; 
                    tagName=A; href=#main-content; class=skip-to-content}, @{outerHTML=<a 
                    href="https://fatimazahra.org" target="_blank" rel="noopener noreferrer" 
                    class="footer-link-icon text-muted-foreground/30 hover:text-honey/60" 
                    title="fatimazahra.org"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" 
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" 
                    stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-globe w-3 h-3" 
                    aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 
                    20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path></svg></a>; tagName=A; 
                    href=https://fatimazahra.org; target=_blank; rel=noopener noreferrer; class=footer-link-icon 
                    text-muted-foreground/30 hover:text-honey/60; title=fatimazahra.org}, @{outerHTML=<a 
                    href="https://airelab.online" target="_blank" rel="noopener noreferrer" 
                    class="footer-link-icon text-muted-foreground/30 hover:text-honey/60" 
                    title="airelab.online"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" 
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" 
                    stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flower2 lucide-flower-2 
                    w-3 h-3" aria-hidden="true"><path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 
                    1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"></path><circle cx="12" cy="8" 
                    r="2"></circle><path d="M12 10v12"></path><path d="M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 
                    5Z"></path><path d="M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z"></path></svg></a>; 
                    tagName=A; href=https://airelab.online; target=_blank; rel=noopener noreferrer; 
                    class=footer-link-icon text-muted-foreground/30 hover:text-honey/60; title=airelab.online}}
ParsedHtml        : 
RawContentLength  : 74019