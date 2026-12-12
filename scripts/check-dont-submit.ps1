#!/usr/bin/env pwsh
# Fails when a tracked or new (untracked, not ignored) file still contains the temporary-debug marker (see the Zibra code guidelines §2.8).
# docs/ is skipped: the design and plan documents describe the marker itself.
$ErrorActionPreference = "Stop"

$Marker = "DONT SUBMIT"

Push-Location "$PSScriptRoot/.."
try {
    $Arguments = @("grep", "--untracked", "-n", "--column", "-I", "-F", $Marker, "--", ".", ":!scripts/check-dont-submit.ps1", ":!docs/")
    $Hits = @(git @Arguments)
    # git grep exits 1 when nothing matches and above 1 on failure.
    if ($LASTEXITCODE -gt 1) {
        throw "git grep for '$Marker' failed."
    }
    if ($LASTEXITCODE -eq 1) {
        Write-Host "No '$Marker' markers found."
        exit 0
    }
    foreach ($Hit in $Hits) {
        $Path, $Line, $Column, $Text = $Hit -split ":", 4
        Write-Host "${Path}(${Line},${Column}): error: '$Marker' marker left in code: $($Text.Trim())"
    }
    Write-Host "Found $($Hits.Count) '$Marker' marker(s)."
    exit 1
}
finally {
    Pop-Location
}
