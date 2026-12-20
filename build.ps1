# build.ps1: builds the Encore installers (.exe and .msi), VMP-signed for DRM.
# Usage: open PowerShell in the Encore folder and run  powershell -ExecutionPolicy Bypass -File .\build.ps1
# ("-ExecutionPolicy Bypass" lets only this script run; Windows blocks .ps1 files by default)
# If your EVS session expired (about every 30 days), it asks for your password once. It never stores the password.

# Python from the environment where the signing tool (castlabs-evs) is installed
$python = Join-Path $env:USERPROFILE '.venvs\evs\Scripts\python.exe'

# If that Python does not exist, warns and stops, because nothing can be signed without it
if (-not (Test-Path $python)) {
  # Error message in red
  Write-Host "Signing tool not found at $python" -ForegroundColor Red
  # Exits with code 1 (= failure)
  exit 1
# End of the if
}

# Moves to the folder of this script (the Encore folder), wherever you run it from
Set-Location $PSScriptRoot

# Says it is going to check the session
Write-Host 'Checking your EVS session...'
# Tries to renew the session WITHOUT asking anything ("--no-ask"); its messages are hidden ("Out-Null")
& $python -m castlabs_evs.account --no-ask refresh 2>&1 | Out-Null

# $LASTEXITCODE other than 0 = the renewal failed, so the session has expired
if ($LASTEXITCODE -ne 0) {
  # Explains what is going on and what to type
  Write-Host 'Your EVS session expired. Type your EVS password (it is not shown while you type).' -ForegroundColor Yellow
  # For "Account Name", Enter is enough if your user already shows in brackets
  Write-Host 'If it asks for Account Name and your user already shows in brackets, just press Enter.'
  # Signs in again; this one does ask, because it needs your password
  & $python -m castlabs_evs.account reauth
  # If that did not work either (wrong password, no internet), warns and stops
  if ($LASTEXITCODE -ne 0) {
    # Error message in red
    Write-Host 'Could not sign in to EVS. Check your password or your internet and run the script again.' -ForegroundColor Red
    # Exits with failure
    exit 1
  # End of the inner if
  }
# End of the if
}

# Says the session is fine and the slow part begins
Write-Host 'EVS session ready. Building and signing the installers (takes a few minutes)...' -ForegroundColor Green
# Builds the installers; the signing step (sign-drm.js) runs by itself inside this
npm run build
# If the build or the signing failed, warns and stops
if ($LASTEXITCODE -ne 0) {
  # Error message in red
  Write-Host 'The build or the signing failed. Check the messages above.' -ForegroundColor Red
  # Exits with failure
  exit 1
# End of the if
}

# Reads the version from package.json to print the exact installer names
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
# Final message with the path of both installers
Write-Host "Done: dist\Encore-Setup-$version.exe and dist\Encore-$version.msi" -ForegroundColor Green
