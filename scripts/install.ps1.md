# Windows PowerShell Installation Companion (`install.ps1`)

Primary cross-platform option (recommended on Windows, macOS, and Linux):

```powershell
npx zealakit@1.0.0 setup --dry-run
npx zealakit@1.0.0 setup --yes
# or install globally
npm i -g zealakit
```

If using a release-pinned PowerShell helper (`install.ps1`), download both files and verify SHA-256 checksums before running with `-DryRun` (never execute piped remote scripts):

```powershell
Get-FileHash .\install.ps1 -Algorithm SHA256
pwsh .\install.ps1 -DryRun
```
