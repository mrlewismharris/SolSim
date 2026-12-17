$ErrorActionPreference='Stop'
if(Test-Path .\.tools\go\bin\go.exe){
 $env:GOROOT="$PSScriptRoot\.tools\go"
 $env:Path="$env:GOROOT\bin;$env:Path"
}
if(!(Test-Path node_modules)){npm.cmd ci}
npm.cmd run build
if($LASTEXITCODE -eq 0){go run . @args}

