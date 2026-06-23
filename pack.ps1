# 在本机打包部署压缩包（Windows PowerShell）
# 用法: .\pack.ps1
# 输出: ..\webhook-receiver-deploy.zip

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$Parent = Split-Path $Root -Parent
$ZipPath = Join-Path $Parent "webhook-receiver-deploy.zip"
$FolderName = Split-Path $Root -Leaf
$TempDir = Join-Path $env:TEMP "webhook-pack-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
$TempProject = Join-Path $TempDir $FolderName

function Convert-ShToLf {
    param([string]$Dir)
    Get-ChildItem -Path $Dir -Recurse -Include "*.sh","*.conf" -File | ForEach-Object {
        $text = [System.IO.File]::ReadAllText($_.FullName)
        $text = $text -replace "`r`n", "`n" -replace "`r", "`n"
        $utf8NoBom = New-Object System.Text.UTF8Encoding $false
        [System.IO.File]::WriteAllText($_.FullName, $text, $utf8NoBom)
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  打包 Webhook 接收器（部署用）" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 复制到临时目录（排除大目录），并统一 .sh 为 Unix 换行
New-Item -ItemType Directory -Path $TempProject -Force | Out-Null
robocopy $Root $TempProject /E /XD node_modules dist .git /XF *.db *.db-journal .env /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "复制项目文件失败" }

Convert-ShToLf $TempProject
Write-Host "[INFO] 已将 .sh / .conf 转为 Unix 换行 (LF)" -ForegroundColor Cyan

Push-Location $TempDir
if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }

& tar -acf $ZipPath `
    --exclude=node_modules `
    --exclude=dist `
    --exclude=.git `
    $FolderName

if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    throw "打包失败"
}

Pop-Location
Remove-Item $TempDir -Recurse -Force

Write-Host "[OK] 已生成: $ZipPath" -ForegroundColor Green
Write-Host ""
Write-Host "上传到 Linux 后执行:" -ForegroundColor Yellow
Write-Host "  unzip -o webhook-receiver-deploy.zip"
Write-Host "  cd webhook-receiver"
Write-Host "  chmod +x deploy.sh stop.sh"
Write-Host "  ./deploy.sh"
Write-Host ""
