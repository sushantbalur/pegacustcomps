# PreToolUse guard for the pegacustcomps repo: the single source of its deny/ask rules.
# Register it in this repo's .claude/settings.json and in any repo (or ~/.claude/settings.json)
# that spawns agents working on this repo. Tool calls outside this repo are ignored.

$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..')).TrimEnd('\')
$repoFwd = $repo -replace '\\', '/'

function Out-Decision([string]$decision, [string]$reason) {
  @{ hookSpecificOutput = @{
      hookEventName            = 'PreToolUse'
      permissionDecision       = $decision
      permissionDecisionReason = "[pegacustcomps repo-guard] $reason"
  } } | ConvertTo-Json -Compress -Depth 4
  exit 0
}

function Test-InRepo([string]$p) {
  if (-not $p) { return $false }
  try { $full = [IO.Path]::GetFullPath($p) } catch { return $false }
  return ($full -eq $repo) -or $full.StartsWith("$repo\", [StringComparison]::OrdinalIgnoreCase)
}

$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }
$tool = $data.tool_name
$in = $data.tool_input

if ($tool -in @('Read', 'Edit', 'Write', 'NotebookEdit', 'MultiEdit')) {
  $path = $in.file_path
  if (-not $path) { $path = $in.notebook_path }
  if (-not (Test-InRepo $path)) { exit 0 }

  $rel = ([IO.Path]::GetFullPath($path).Substring($repo.Length).TrimStart('\')) -replace '\\', '/'
  $isWrite = $tool -ne 'Read'

  if ($rel -match '^keys(/|$)' -or $rel -match '(^|/)\.env') {
    Out-Decision 'deny' "Secrets ($rel) must not be read or written."
  }
  if (-not $isWrite) { exit 0 }

  if ($rel -match '^(Areteans_SushLib|store|dist|lib|node_modules|coverage)(/|$)') {
    Out-Decision 'deny' "$rel is generated output; change the source under src/components instead."
  }
  $branch = (& git -C $repo branch --show-current 2>$null)
  if ($branch) { $branch = $branch.Trim() }
  if ($branch -in @('master', 'main', 'production')) {
    Out-Decision 'deny' "Repo is on '$branch'. Per AGENTS.md/git-ops: git -C $repo switch master; git -C $repo pull; git -C $repo switch -c fix/<desc> (or feat/, chore/, docs/) before editing."
  }
  if ($rel -match '^(package\.json|tasks\.config\.json|AGENTS\.md|CLAUDE\.md)$' -or $rel -match '^(\.github|\.claude)/') {
    Out-Decision 'ask' "$rel is repo configuration; confirm this change."
  }
  exit 0
}

if ($tool -in @('PowerShell', 'Bash')) {
  $cmd = [string]$in.command
  $cwdIn = Test-InRepo ([string]$data.cwd)
  $mentions = $cmd.IndexOf($repo, [StringComparison]::OrdinalIgnoreCase) -ge 0 -or
              $cmd.IndexOf($repoFwd, [StringComparison]::OrdinalIgnoreCase) -ge 0
  if (-not ($cwdIn -or $mentions)) { exit 0 }

  $deny = @(
    @('npm run (delete|rename|move|switchLib|restore|import)', 'Destructive DX CLI command; only the user runs it.'),
    @('git\b.*\bpush\b.*(--force|\s-f\b|--force-with-lease)', 'Force push is not allowed.'),
    @('git\b.*\bpush\b.*\b(master|main|production)\b', 'Pushing to a protected branch is not allowed.'),
    @('--no-verify', 'Skipping git hooks is not allowed.'),
    @('gh\s+pr\s+merge', 'Never merge PRs; a human reviewer merges.'),
    @('git\b.*\breset\s+--hard', 'Hard reset discards work; ask the user to do it.'),
    @('(Read|Get-Content|cat|type)\b.*[\\/]keys[\\/]', 'Secrets under keys/ must not be read.')
  )
  foreach ($r in $deny) { if ($cmd -match $r[0]) { Out-Decision 'deny' $r[1] } }

  $ask = @(
    @('git\b.*\bpush\b', 'git push publishes the branch; confirm.'),
    @('npm run (publish\w*|authenticate|create|createLib)\b', 'This DX CLI command changes the Pega server or scaffolds code; confirm.'),
    @('npm (install|i|uninstall|update)\b', 'Dependency changes need consent (AGENTS.md third-party rule); confirm.')
  )
  foreach ($r in $ask) { if ($cmd -match $r[0]) { Out-Decision 'ask' $r[1] } }
}
exit 0
