<?php
/* Equipment Lists — tiny private storage API for alifarrokhian.com/lists/
   - Ali signs in with his own password (set once with a one-time setup code).
   - Lists are stored as JSON files outside the public web folder when possible.
   - Share links: a long random token per person, read-only, can be revoked. */

declare(strict_types=1);

const SETUP_CODE_SHA256 = '67e64c861eb46dac55f2e4b559378943348c352410e476091747c1aa2bba5a3d';
const TOKEN_DAYS = 120;
const MAX_LIST_BYTES = 1500000;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function out($data, int $code = 200): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $msg, int $code = 400): void { out(['error' => $msg], $code); }

/* ---------- where the data lives ---------- */
function data_dir(): string {
  static $dir = null; if ($dir !== null) return $dir;
  $cands = [];
  if (!empty($_SERVER['DOCUMENT_ROOT'])) $cands[] = dirname(rtrim($_SERVER['DOCUMENT_ROOT'], '/')) . '/lists-data';
  $cands[] = __DIR__ . '/data';
  foreach ($cands as $c) {
    if ((is_dir($c) || @mkdir($c, 0700, true)) && is_writable($c)) {
      if (strpos(realpath($c) ?: $c, realpath(__DIR__) ?: __DIR__) === 0) {   // inside the web folder: lock it down
        if (!is_file("$c/.htaccess")) @file_put_contents("$c/.htaccess", "Require all denied\nDeny from all\n");
        if (!is_file("$c/index.html")) @file_put_contents("$c/index.html", '');
      }
      foreach (['lists'] as $sub) if (!is_dir("$c/$sub")) @mkdir("$c/$sub", 0700, true);
      return $dir = $c;
    }
  }
  fail('Storage is not writable on this server.', 500);
  return '';
}
function jread(string $file, $default) {
  $p = data_dir() . '/' . $file; if (!is_file($p)) return $default;
  $raw = @file_get_contents($p); if ($raw === false) return $default;
  $v = json_decode($raw, true); return $v === null ? $default : $v;
}
function jwrite(string $file, $data): void {
  $p = data_dir() . '/' . $file; $tmp = $p . '.' . bin2hex(random_bytes(4)) . '.tmp';
  $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  if ($json === false || @file_put_contents($tmp, $json, LOCK_EX) === false || !@rename($tmp, $p)) { @unlink($tmp); fail('Could not save.', 500); }
  @chmod($p, 0600);
}
function valid_id($id): bool { return is_string($id) && preg_match('/^[A-Za-z0-9_-]{3,48}$/', $id) === 1; }
function b64url(string $b): string { return rtrim(strtr(base64_encode($b), '+/', '-_'), '='); }

/* ---------- auth ---------- */
function slugify(string $v): string {
  $v = strtr(mb_strtolower_safe($v), ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss']);
  if (function_exists('iconv')) { $x = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $v); if ($x !== false) $v = strtolower($x); }
  $v = trim(preg_replace('/[^a-z0-9]+/', '-', $v), '-');
  return rtrim(substr($v, 0, 40), '-');
}
function mb_strtolower_safe(string $v): string { return function_exists('mb_strtolower') ? mb_strtolower($v, 'UTF-8') : strtolower($v); }
function rand_code(int $n): string { $c = 'abcdefghijkmnpqrstuvwxyz23456789'; $o = ''; for ($i = 0; $i < $n; $i++) $o .= $c[random_int(0, strlen($c) - 1)]; return $o; }
function auth(): array { return jread('auth.json', ['hash' => null, 'tokens' => [], 'fails' => []]); }
function set_cookie(string $v, int $exp): void {
  setcookie('afl_t', $v, ['expires' => $exp, 'path' => '/lists/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
}
function authed(): bool {
  $t = $_COOKIE['afl_t'] ?? ''; if (!is_string($t) || strlen($t) < 20) return false;
  $a = auth(); $h = hash('sha256', $t); $now = time();
  foreach ($a['tokens'] ?? [] as $tok) if (hash_equals($tok['h'], $h) && $tok['exp'] > $now) return true;
  return false;
}
function require_auth(): void { if (!authed()) fail('Not signed in.', 401); }
function issue_token(array &$a): void {
  $t = b64url(random_bytes(32)); $exp = time() + TOKEN_DAYS * 86400;
  $a['tokens'] = array_values(array_filter($a['tokens'] ?? [], fn($x) => $x['exp'] > time()));
  $a['tokens'][] = ['h' => hash('sha256', $t), 'exp' => $exp];
  $a['tokens'] = array_slice($a['tokens'], -20);
  set_cookie($t, $exp);
}
function throttle(array &$a): void {
  $now = time(); $a['fails'] = array_values(array_filter($a['fails'] ?? [], fn($t) => $t > $now - 900));
  if (count($a['fails']) >= 8) fail('Too many attempts. Try again in 15 minutes.', 429);
}
function failed_attempt(array &$a): void { $a['fails'][] = time(); jwrite('auth.json', $a); sleep(1); }

/* ---------- request ---------- */
$a = $_GET['a'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = [];
if ($method === 'POST') {
  if (($_SERVER['HTTP_X_AFL'] ?? '') !== '1') fail('Bad request.', 403);           // blocks cross-site form posts
  $raw = file_get_contents('php://input', false, null, 0, MAX_LIST_BYTES + 200000);
  $body = json_decode($raw ?: '{}', true); if (!is_array($body)) fail('Bad JSON.');
}

switch ($a) {
  case 'state': {
    $au = auth();
    out(['authed' => authed(), 'setup' => empty($au['hash'])]);
  }
  case 'setup': {
    if ($method !== 'POST') fail('POST only.', 405);
    $au = auth(); if (!empty($au['hash'])) fail('Already set up.', 409);
    throttle($au);
    $code = strtoupper(trim((string)($body['code'] ?? '')));
    if (!hash_equals(SETUP_CODE_SHA256, hash('sha256', $code))) { failed_attempt($au); fail('The setup code is not right.', 403); }
    $pw = (string)($body['password'] ?? ''); if (strlen($pw) < 1) fail('Enter a password.');
    $au['hash'] = password_hash($pw, PASSWORD_DEFAULT); $au['fails'] = [];
    issue_token($au); jwrite('auth.json', $au); out(['ok' => true]);
  }
  case 'login': {
    if ($method !== 'POST') fail('POST only.', 405);
    $au = auth(); if (empty($au['hash'])) fail('Not set up yet.', 409);
    throttle($au);
    if (!password_verify((string)($body['password'] ?? ''), $au['hash'])) { failed_attempt($au); fail('Wrong password.', 403); }
    if (password_needs_rehash($au['hash'], PASSWORD_DEFAULT)) $au['hash'] = password_hash((string)$body['password'], PASSWORD_DEFAULT);
    $au['fails'] = []; issue_token($au); jwrite('auth.json', $au); out(['ok' => true]);
  }
  case 'logout': {
    $t = $_COOKIE['afl_t'] ?? '';
    if (is_string($t) && $t !== '') { $au = auth(); $h = hash('sha256', $t); $au['tokens'] = array_values(array_filter($au['tokens'] ?? [], fn($x) => !hash_equals($x['h'], $h))); jwrite('auth.json', $au); }
    set_cookie('', time() - 3600); out(['ok' => true]);
  }
  case 'password': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $au = auth(); throttle($au);
    if (!password_verify((string)($body['old'] ?? ''), $au['hash'])) { failed_attempt($au); fail('Current password is wrong.', 403); }
    $pw = (string)($body['password'] ?? ''); if (strlen($pw) < 1) fail('Enter a password.');
    $au['hash'] = password_hash($pw, PASSWORD_DEFAULT); $au['tokens'] = []; issue_token($au); jwrite('auth.json', $au); out(['ok' => true]);
  }

  case 'all': {
    require_auth();
    $lists = [];
    foreach (glob(data_dir() . '/lists/*.json') ?: [] as $f) { $v = json_decode((string)@file_get_contents($f), true); if (is_array($v)) $lists[] = $v; }
    out(['lists' => $lists, 'settings' => jread('settings.json', null)]);
  }
  case 'save': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $l = $body['list'] ?? null; if (!is_array($l) || !valid_id($l['id'] ?? null)) fail('Bad list.');
    if (strlen(json_encode($l)) > MAX_LIST_BYTES) fail('List too large.', 413);
    jwrite('lists/' . $l['id'] . '.json', $l); out(['ok' => true]);
  }
  case 'delete': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $id = $body['id'] ?? ''; if (!valid_id($id)) fail('Bad id.');
    @unlink(data_dir() . '/lists/' . $id . '.json');
    $sh = jread('shares.json', []); foreach ($sh as $t => $s) if (($s['list'] ?? '') === $id) unset($sh[$t]); jwrite('shares.json', $sh);
    out(['ok' => true]);
  }
  case 'settings': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $s = $body['settings'] ?? null; if (!is_array($s)) fail('Bad settings.');
    jwrite('settings.json', $s); out(['ok' => true]);
  }

  /* ---------- share links ---------- */
  case 'shares': {
    require_auth();
    $id = $_GET['list'] ?? ''; $sh = jread('shares.json', []); $res = [];
    foreach ($sh as $t => $s) if ($id === '' || ($s['list'] ?? '') === $id) $res[] = ['token' => $t] + $s;
    usort($res, fn($x, $y) => ($y['created'] ?? 0) <=> ($x['created'] ?? 0));
    out(['shares' => $res]);
  }
  case 'share': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $id = $body['list'] ?? ''; if (!valid_id($id) || !is_file(data_dir() . "/lists/$id.json")) fail('List not found.', 404);
    $label = trim((string)($body['label'] ?? '')); $label = function_exists('mb_substr') ? mb_substr($label, 0, 60) : substr($label, 0, 60);
    $slug = slugify((string)($body['slug'] ?? '')); if ($slug === '') $slug = 'list';
    $sh = jread('shares.json', []);
    do { $t = $slug . '-' . rand_code(6); } while (isset($sh[$t])); $sh[$t] = ['list' => $id, 'label' => $label, 'created' => time(), 'views' => 0, 'seen' => null]; jwrite('shares.json', $sh);
    out(['token' => $t]);
  }
  case 'unshare': {
    require_auth(); if ($method !== 'POST') fail('POST only.', 405);
    $t = (string)($body['token'] ?? ''); $sh = jread('shares.json', []); unset($sh[$t]); jwrite('shares.json', $sh); out(['ok' => true]);
  }
  case 'view': {
    $t = (string)($_GET['t'] ?? ''); if (!preg_match('/^[A-Za-z0-9_-]{8,80}$/', $t)) fail('This link is not valid.', 404);
    $sh = jread('shares.json', []); $s = $sh[$t] ?? null;
    if (!$s) { usleep(300000); fail('This link is no longer available.', 404); }
    $l = jread('lists/' . $s['list'] . '.json', null); if (!$l) fail('This link is no longer available.', 404);
    unset($l['estimate']);                                                   // private cost estimate never leaves
    $st = jread('settings.json', []) ?: [];
    $pub = array_intersect_key($st, array_flip(['name', 'role', 'phone', 'email', 'web', 'accent', 'dateFormat']));
    $sh[$t]['views'] = ($s['views'] ?? 0) + 1; $sh[$t]['seen'] = time(); jwrite('shares.json', $sh);
    out(['list' => $l, 'settings' => $pub]);
  }
  default: fail('Unknown action.', 404);
}
