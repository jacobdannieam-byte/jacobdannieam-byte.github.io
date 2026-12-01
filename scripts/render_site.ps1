$ErrorActionPreference = "Stop"

New-Item -ItemType Directory -Force -Path "dist/site" | Out-Null
uv run render -m s
Copy-Item -Path "dist/site/*" -Destination "site/" -Recurse -Force

if (Get-Command bundle -ErrorAction SilentlyContinue) {
    Push-Location site
    try {
        bundle exec jekyll serve --livereload
    }
    finally {
        Pop-Location
    }
}
else {
    Write-Host "Generated site/rendered_*.md from data.yaml successfully."
    Write-Host "Ruby/Bundler ('bundle') is not installed locally, so Jekyll cannot serve a local preview yet."
    Write-Host "To preview locally on Windows:"
    Write-Host "  1. winget install RubyInstallerTeam.RubyWithDevKit.3.3"
    Write-Host "  2. Restart your terminal, then run: cd site; bundle install; bundle exec jekyll serve"
    Write-Host "Or push to 'main' on GitHub to let GitHub Actions build and deploy to GitHub Pages automatically."
}
