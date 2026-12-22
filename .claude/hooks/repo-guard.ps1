<#
.SYNOPSIS
  PreToolUse guard for the pegacustcomps repo: the single source of its deny/ask rules.

.DESCRIPTION
  Claude Code runs this script before every matching tool call (see the "hooks" block in
  .claude/settings.json). It receives the pending call as JSON on stdin and either:
    - prints a JSON decision ('deny' or 'ask') with a reason, or
    - prints nothing, which lets the call continue through the normal permission rules.

  It guards two kinds of calls:
    1. File tools (Read, Edit, Write, MultiEdit, NotebookEdit): blocks secrets and generated
       output, blocks edits while on a protected branch, and asks before config changes.
    2. Shell tools (PowerShell, Bash): blocks destructive or unsafe commands and asks before
       commands that publish, scaffold or change dependencies.

  Tool calls that do not touch this repo are ignored, so the hook is safe to register in
  other repos (or in ~/.claude/settings.json) whose agents may work on this repo.

  Fail-open: if the input cannot be parsed or no rule matches, the script exits 0 silently.

.NOTES
  Register in this repo's .claude/settings.json and in any repo (or ~/.claude/settings.json)
  that spawns agents working on this repo. GitHub Copilot CLI also runs it from
  .claude/settings.json (once the folder is trusted), mapping its tools to Read, Edit and Bash.
  Input fields used: tool_name, tool_input (file_path / notebook_path / path / command, or
  Copilot's patch text for Edit), cwd.
#>

# Repo root = two folders up from this script (.claude\hooks\ -> repo). Trailing '\' removed
# so path prefix checks below are exact.
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..')).TrimEnd('\')
# Same root with forward slashes, to spot the repo in Bash-style command text (C:/Work/...).
$repoFwd = $repo -replace '\\', '/'

<#
.SYNOPSIS
  Prints a PreToolUse decision for Claude Code and ends the script.
.PARAMETER decision
  'deny' blocks the tool call; 'ask' makes Claude Code prompt the user.
.PARAMETER reason
  Shown to the user and the model; prefixed so it is clear which hook decided.
#>
function Out-Decision([string]$decision, [string]$reason) {
  # Shape required by Claude Code's PreToolUse hook output.
  @{ hookSpecificOutput = @{
      hookEventName            = 'PreToolUse'
      permissionDecision       = $decision
      permissionDecisionReason = "[pegacustcomps repo-guard] $reason"
  } } | ConvertTo-Json -Compress -Depth 4
  # Exit 0 so Claude Code reads the JSON on stdout (a non-zero exit is handled differently).
  exit 0
}

<#
.SYNOPSIS
  Returns $true when a path is the repo root or anything inside it.
.PARAMETER p
  Absolute or relative path; an empty or invalid path returns $false.
#>
function Test-InRepo([string]$p) {
  if (-not $p) { return $false }
  # Normalise '..', '.' and slash direction; an invalid path is treated as outside the repo.
  try { $full = [IO.Path]::GetFullPath($p) } catch { return $false }
  # Match the root itself, or a path under "<repo>\" (case-insensitive, as on Windows).
  # The trailing '\' stops a sibling such as "pegacustcomps-old" from matching.
  return ($full -eq $repo) -or $full.StartsWith("$repo\", [StringComparison]::OrdinalIgnoreCase)
}

# ---- Read the pending tool call -----------------------------------------------------------

# Claude Code sends one JSON object on stdin.
$raw = [Console]::In.ReadToEnd()
# Unparseable input: fail open and let normal permissions decide.
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }
$tool = $data.tool_name   # e.g. 'Edit', 'PowerShell'
$in = $data.tool_input    # the tool's arguments

# ---- 1. File tools ------------------------------------------------------------------------

if ($tool -in @('Read', 'Edit', 'Write', 'NotebookEdit', 'MultiEdit')) {
  # Claude Code sends file_path (notebook_path for notebooks); Copilot CLI sends path for reads
  # and, for edits, the patch text itself, whose '*** Add/Update/Delete File:' and
  # '*** Move to:' headers name every file it touches.
  $paths = @()
  if ($in -is [string]) {
    $paths = [regex]::Matches($in, '(?m)^\*\*\* (?:(?:Add|Update|Delete) File|Move to): *(.+?)\s*$') |
      ForEach-Object { $_.Groups[1].Value }
  } else {
    $paths = @($in.file_path, $in.notebook_path, $in.path) | Where-Object { $_ }
  }
  # Relative paths (Copilot patches may use them) are resolved against the session folder.
  $base = if ($data.cwd) { [string]$data.cwd } else { $repo }
  $paths = $paths | ForEach-Object { if ([IO.Path]::IsPathRooted($_)) { $_ } else { Join-Path $base $_ } }
  # Files outside this repo are not this hook's concern.
  $paths = @($paths | Where-Object { Test-InRepo $_ })
  if (-not $paths) { exit 0 }

  # Repo-relative paths with forward slashes (e.g. 'src/components/x/index.tsx'),
  # so the regexes below work whatever slash style the tool used.
  $rels = $paths | ForEach-Object {
    ([IO.Path]::GetFullPath($_).Substring($repo.Length).TrimStart('\')) -replace '\\', '/'
  }
  # Every file tool except Read changes the file.
  $isWrite = $tool -ne 'Read'

  # Secrets: keys/ (local HTTPS cert and key) and any .env* file, in any folder.
  # Blocked for reading as well as writing.
  foreach ($rel in $rels) {
    if ($rel -match '^keys(/|$)' -or $rel -match '(^|/)\.env') {
      Out-Decision 'deny' "Secrets ($rel) must not be read or written."
    }
  }
  # Every other read is allowed.
  if (-not $isWrite) { exit 0 }

  # Generated or installed folders: edits would be overwritten by the next build or install.
  foreach ($rel in $rels) {
    if ($rel -match '^(Areteans_SushLib|store|dist|lib|node_modules|coverage)(/|$)') {
      Out-Decision 'deny' "$rel is generated output; change the source under src/components instead."
    }
  }

  # Protected branches: work must happen on a feat/, fix/, chore/ or docs/ branch.
  # Errors (e.g. git missing) are discarded, leaving $branch empty so the check is skipped.
  $branch = (& git -C $repo branch --show-current 2>$null)
  if ($branch) { $branch = $branch.Trim() }
  if ($branch -in @('master', 'main', 'production')) {
    # The reason includes the exact commands to recover, so the agent can fix it itself.
    Out-Decision 'deny' "Repo is on '$branch'. Per AGENTS.md/git-ops: git -C $repo switch master; git -C $repo pull; git -C $repo switch -c fix/<desc> (or feat/, chore/, docs/) before editing."
  }

  # Repo configuration (root config files, .github/ and .claude/, including this script):
  # allowed, but only after the user confirms.
  foreach ($rel in $rels) {
    if ($rel -match '^(package\.json|tasks\.config\.json|AGENTS\.md|CLAUDE\.md)$' -or $rel -match '^(\.github|\.claude)/') {
      Out-Decision 'ask' "$rel is repo configuration; confirm this change."
    }
  }

  # Any other write in the repo (e.g. src/components/**) proceeds to normal permissions.
  exit 0
}

# ---- 2. Shell tools -----------------------------------------------------------------------

if ($tool -in @('PowerShell', 'Bash')) {
  $cmd = [string]$in.command
  # A command concerns this repo if it runs from inside it...
  $cwdIn = Test-InRepo ([string]$data.cwd)
  # ...or names the repo path in either slash style (e.g. 'git -C C:\Work\...\pegacustcomps').
  $mentions = $cmd.IndexOf($repo, [StringComparison]::OrdinalIgnoreCase) -ge 0 -or
              $cmd.IndexOf($repoFwd, [StringComparison]::OrdinalIgnoreCase) -ge 0
  # Otherwise ignore it.
  if (-not ($cwdIn -or $mentions)) { exit 0 }

  # Deny rules: @(regex, reason). Checked first, so a deny always beats an ask.
  # -match is case-insensitive and matches anywhere in the text, so chained commands are covered.
  $deny = @(
    # DX CLI commands that remove or rewrite components or libraries.
    @('npm run (delete|rename|move|switchLib|restore|import)', 'Destructive DX CLI command; only the user runs it.'),
    # Force pushes rewrite remote history.
    @('git\b.*\bpush\b.*(--force|\s-f\b|--force-with-lease)', 'Force push is not allowed.'),
    # Any push whose text names a protected branch (e.g. 'origin master', 'HEAD:main').
    @('git\b.*\bpush\b.*\b(master|main|production)\b', 'Pushing to a protected branch is not allowed.'),
    # Bypassing pre-commit / pre-push hooks.
    @('--no-verify', 'Skipping git hooks is not allowed.'),
    # Merging is for a human reviewer.
    @('gh\s+pr\s+merge', 'Never merge PRs; a human reviewer merges.'),
    # Discards uncommitted work.
    @('git\b.*\breset\s+--hard', 'Hard reset discards work; ask the user to do it.'),
    # Shell reads of keys/, which the file-tool rule above cannot see.
    @('(Read|Get-Content|cat|type)\b.*[\\/]keys[\\/]', 'Secrets under keys/ must not be read.')
  )
  # First matching rule decides; Out-Decision exits the script.
  foreach ($r in $deny) { if ($cmd -match $r[0]) { Out-Decision 'deny' $r[1] } }

  # Ask rules: allowed after the user confirms.
  $ask = @(
    # Any other push (feature branches): it publishes work to GitHub.
    @('git\b.*\bpush\b', 'git push publishes the branch; confirm.'),
    # DX CLI commands that change the Pega server or generate code.
    @('npm run (publish\w*|authenticate|create|createLib)\b', 'This DX CLI command changes the Pega server or scaffolds code; confirm.'),
    # Dependency changes fall under the AGENTS.md third-party library consent rule.
    @('npm (install|i|uninstall|update)\b', 'Dependency changes need consent (AGENTS.md third-party rule); confirm.')
  )
  foreach ($r in $ask) { if ($cmd -match $r[0]) { Out-Decision 'ask' $r[1] } }
}

# No rule matched (or another tool): print nothing and let the call continue.
exit 0
