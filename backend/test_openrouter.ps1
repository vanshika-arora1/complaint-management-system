# Test script for OpenRouter API
# Usage: Set OPENROUTER_API_KEY environment variable first, then run this script

$apiKey = $env:OPENROUTER_API_KEY
if (-not $apiKey) {
    Write-Host "ERROR: Set OPENROUTER_API_KEY environment variable first"
    exit 1
}

$headers = @{
    Authorization = "Bearer $apiKey"
    "Content-Type" = "application/json"
    "HTTP-Referer" = "http://localhost:5174"
}

$body = @{
    model = "deepseek/deepseek-v4-flash:free"
    messages = @(@{role="user"; content="Say OK"})
    max_tokens = 10
} | ConvertTo-Json -Depth 5

try {
    $resp = Invoke-RestMethod -Uri "https://openrouter.ai/api/v1/chat/completions" `
        -Method POST -Headers $headers -Body $body -TimeoutSec 20
    Write-Host "SUCCESS: $($resp.choices[0].message.content)"
} catch {
    Write-Host "FAIL: $($_.Exception.Message)"
}
