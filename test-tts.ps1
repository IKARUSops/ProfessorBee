#Requires -Version 5.0
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

try {
    Write-Host "Testing TTS endpoint on Azure..."
    $uri = "https://professorbee-web-omar123.azurewebsites.net/api/tts"
    $body = @{ text = "Testing Kokoro audio generation on Azure" } | ConvertTo-Json
    
    $response = Invoke-WebRequest -Uri $uri `
        -Method Post `
        -ContentType "application/json" `
        -Body $body `
        -TimeoutSec 30 `
        -UseBasicParsing
    
    Write-Host "Status Code: $($response.StatusCode)"
    $content = $response.Content | ConvertFrom-Json
    
    if ($content.audioAvailable) {
        Write-Host "✅ SUCCESS: Audio generated!"
        Write-Host "Audio available: $($content.audioAvailable)"
        if ($content.duration) {
            Write-Host "Duration: $($content.duration)ms"
        }
    } else {
        Write-Host "❌ FAILED: Audio not available"
        if ($content.error) {
            Write-Host "Error: $($content.error)"
        }
    }
} catch {
    Write-Host "❌ Exception: $($_.Exception.Message)"
    Write-Host $_.Exception
}
