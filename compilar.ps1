# compilar.ps1: arma el instalador de Encore firmado para DRM.
# Uso: abre PowerShell en la carpeta de Encore y escribe  powershell -ExecutionPolicy Bypass -File .\compilar.ps1
# ("-ExecutionPolicy Bypass" deja correr solo este script; Windows bloquea los .ps1 por defecto)
# Si tu sesion de EVS caduco (pasa como cada 30 dias), te pide la contrasena una vez. No guarda la contrasena en ningun lado.

# Python del entorno donde esta instalada la herramienta de firma (castlabs-evs)
$python = Join-Path $env:USERPROFILE '.venvs\evs\Scripts\python.exe'

# Si ese Python no existe, avisa y termina, porque sin el no se puede firmar
if (-not (Test-Path $python)) {
  # Mensaje de error en rojo
  Write-Host "No encuentro la herramienta de firma en $python" -ForegroundColor Red
  # Termina con codigo 1 (= fallo)
  exit 1
# Fin del if
}

# Se mueve a la carpeta donde esta este script (la de Encore), sin importar desde donde lo corras
Set-Location $PSScriptRoot

# Avisa que va a revisar la sesion
Write-Host 'Revisando tu sesion de EVS...'
# Intenta renovar la sesion SIN preguntar nada ("--no-ask"); sus mensajes se ocultan ("Out-Null")
& $python -m castlabs_evs.account --no-ask refresh 2>&1 | Out-Null

# $LASTEXITCODE distinto de 0 = la renovacion fallo, o sea que la sesion ya caduco
if ($LASTEXITCODE -ne 0) {
  # Explica que pasa y que tiene que escribir
  Write-Host 'Tu sesion de EVS caduco. Escribe tu contrasena de EVS (no se ve mientras escribes).' -ForegroundColor Yellow
  # En "Account Name" basta con Enter si ya aparece tu usuario entre corchetes
  Write-Host 'Si te pide Account Name y ya aparece tu usuario entre corchetes, solo da Enter.'
  # Vuelve a iniciar sesion; aqui si pregunta, porque necesita tu contrasena
  & $python -m castlabs_evs.account reauth
  # Si tampoco funciono (contrasena mal, sin internet), avisa y termina
  if ($LASTEXITCODE -ne 0) {
    # Mensaje de error en rojo
    Write-Host 'No se pudo iniciar sesion en EVS. Revisa tu contrasena o tu internet y vuelve a correr el script.' -ForegroundColor Red
    # Termina con fallo
    exit 1
  # Fin del if interno
  }
# Fin del if
}

# Avisa que la sesion esta bien y que empieza lo tardado
Write-Host 'Sesion de EVS lista. Armando y firmando el instalador (tarda unos minutos)...' -ForegroundColor Green
# Arma el instalador; el paso de firma (firmar-drm.js) corre solo dentro de esto
npm run build
# Si el armado o la firma fallaron, avisa y termina
if ($LASTEXITCODE -ne 0) {
  # Mensaje de error en rojo
  Write-Host 'Fallo el armado o la firma. Revisa los mensajes de arriba.' -ForegroundColor Red
  # Termina con fallo
  exit 1
# Fin del if
}

# Lee la version de package.json para decir el nombre exacto del instalador
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
# Mensaje final con la ruta de los dos instaladores
Write-Host "Listo: dist\Encore-Setup-$version.exe y dist\Encore-$version.msi" -ForegroundColor Green
