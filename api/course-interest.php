<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $body): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    respond(405, ['available' => false]);
}

$root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
$configuredStorage = getenv('MOOLARIS_INTAKE_DIRECTORY');
$storage = is_string($configuredStorage) && $configuredStorage !== '' ? realpath($configuredStorage) : false;
$origin = getenv('MOOLARIS_INTAKE_ORIGIN');
$rateSecret = getenv('MOOLARIS_INTAKE_RATE_SECRET');
if (
    !$root || !$storage || !is_dir($storage) || !is_writable($storage) ||
    str_starts_with($storage . DIRECTORY_SEPARATOR, $root . DIRECTORY_SEPARATOR) ||
    !is_string($origin) || !preg_match('#^https://(?:www\.)?moolaris\.com$#D', $origin) ||
    !is_string($rateSecret) || strlen($rateSecret) < 32 ||
    !class_exists(PDO::class) || !in_array('sqlite', PDO::getAvailableDrivers(), true)
) {
    respond(503, ['available' => false]);
}

$database = $storage . DIRECTORY_SEPARATOR . 'course-intake.sqlite3';
if (is_link($database) || (file_exists($database) && (!is_file($database) || !is_writable($database)))) {
    respond(503, ['available' => false]);
}
if ($method === 'GET') {
    respond(200, ['available' => true]);
}
if (!isset($_SERVER['HTTP_ORIGIN']) || !hash_equals($origin, $_SERVER['HTTP_ORIGIN']) ||
    (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] !== 'same-origin')) {
    respond(403, ['accepted' => false]);
}
$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($contentType !== 'application/json') respond(415, ['accepted' => false]);
$payload = file_get_contents('php://input', false, null, 0, 4097);
if (!is_string($payload) || strlen($payload) > 4096) respond(413, ['accepted' => false]);
try {
    $body = json_decode($payload, true, 8, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    respond(400, ['accepted' => false]);
}
if (!is_array($body)) respond(400, ['accepted' => false]);

$courses = ['embedded-systems', 'advanced-embedded', 'pcb-design', 'iot-esp32', 'aiot'];
$course = $body['course'] ?? null;
$name = $body['name'] ?? null;
$email = $body['email'] ?? null;
if (
    !is_string($course) || !in_array($course, $courses, true) ||
    !is_string($name) || !preg_match('/^[^\p{C}]{1,90}$/uD', trim($name)) ||
    !is_string($email) || strlen($email) > 254 || !filter_var(trim($email), FILTER_VALIDATE_EMAIL) ||
    ($body['consent'] ?? null) !== 'yes' || ($body['website'] ?? '') !== ''
) {
    respond(422, ['accepted' => false]);
}

$name = trim($name);
$email = strtolower(trim($email));
$now = time();
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = hash_hmac('sha256', $ip, $rateSecret);
umask(0077);
try {
    $db = new PDO('sqlite:' . $database, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout=3000');
    $db->exec('CREATE TABLE IF NOT EXISTS course_enquiries (
        reference TEXT PRIMARY KEY,
        course TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        consent_at INTEGER NOT NULL
    )');
    $db->exec('CREATE TABLE IF NOT EXISTS submission_limits (
        bucket TEXT NOT NULL,
        submitted_at INTEGER NOT NULL
    )');
    $db->exec('CREATE INDEX IF NOT EXISTS submission_limits_bucket ON submission_limits(bucket, submitted_at)');
    $db->exec('BEGIN IMMEDIATE TRANSACTION');

    $pruneLimits = $db->prepare('DELETE FROM submission_limits WHERE submitted_at < ?');
    $pruneLimits->execute([$now - 3600]);
    $limit = $db->prepare('SELECT COUNT(*) FROM submission_limits WHERE bucket = ?');
    $limit->execute([$bucket]);
    if ((int) $limit->fetchColumn() >= 12) {
        $db->exec('ROLLBACK');
        respond(429, ['accepted' => false]);
    }
    $recordAttempt = $db->prepare('INSERT INTO submission_limits(bucket, submitted_at) VALUES (?, ?)');
    $recordAttempt->execute([$bucket, $now]);
    $pruneData = $db->prepare('DELETE FROM course_enquiries WHERE created_at < ?');
    $pruneData->execute([$now - 90 * 86400]);
    $reference = bin2hex(random_bytes(6));
    $insert = $db->prepare('INSERT INTO course_enquiries(reference, course, name, email, created_at, consent_at) VALUES (?, ?, ?, ?, ?, ?)');
    $insert->execute([$reference, $course, $name, $email, $now, $now]);
    $db->exec('COMMIT');
    respond(201, ['accepted' => true, 'reference' => $reference]);
} catch (Throwable $exception) {
    // Avoid logging submitted fields or sending storage paths to visitors.
    error_log('MOOLARIS course enquiry storage did not confirm a write.');
    respond(503, ['accepted' => false]);
}
