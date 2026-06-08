## Run Full Project PowerShell Script
# This script starts the backend API server, the frontend development server, and the mobile Expo app in separate terminal windows.
# Place this file at the project root: c:\Users\bansh\OneDrive\Desktop\new project 11\run_full_project.ps1

# Ensure script runs from the project root
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

# Function to start a process in a new window
function Start-Terminal($title, $command, $workingDir) {
    Write-Host "Starting $title..."
    $escapedCmd = $command.Replace('"', '\"')
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$workingDir`"; $escapedCmd" -WorkingDirectory $workingDir -WindowStyle Normal -PassThru | Out-Null
}

# 1. Backend (FastAPI) – runs uvicorn on port 8000
$backendDir = Join-Path $projectRoot "backend"
$backendCmd = "..\.venv\Scripts\python.exe -m main"  # Use virtual environment python
Start-Terminal "Backend (FastAPI)" $backendCmd $backendDir

# 2. Frontend (Vite + React) – runs npm dev server (usually http://localhost:5173)
$frontendDir = Join-Path $projectRoot "frontend"
# Install deps if needed, then start dev server
$frontendCmd = "npm install; npm run dev"
Start-Terminal "Frontend (Vite)" $frontendCmd $frontendDir

# 3. Mobile (Expo) – launches Expo development client
$mobileDir = Join-Path $projectRoot "mobile"
$mobileCmd = "npm install; npx expo start"
Start-Terminal "Mobile (Expo)" $mobileCmd $mobileDir

Write-Host "All components launched. Inspect each terminal window for logs and interact as needed."
