<?php
declare(strict_types=1);

$app_config_file = dirname(__DIR__, 2) . '/bootstrap/app_config.php';

if (!file_exists($app_config_file)) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'message' => 'Error: Falta la carpeta bootstrap/ en la raíz del servidor. Por favor súbela para que la API funcione.'
    ]);
    exit;
}

require_once $app_config_file;

$config = app_config();

// Configuración de errores para API
error_reporting(E_ALL);
ini_set('display_errors', $config['app_debug'] ? '1' : '0');

// Conexión independiente para la API
try {
    $conn = new mysqli(
        $config['db']['host'],
        $config['db']['username'],
        $config['db']['password'],
        $config['db']['database'],
        $config['db']['port']
    );
    $conn->set_charset($config['db']['charset']);
} catch (Throwable $e) {
    error_log($e->getMessage());
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'message' => 'Error de conexión a base de datos en la API.',
        'debug' => $config['app_debug'] ? $e->getMessage() : null
    ]);
    exit;
}

function api_config(): array
{
    return app_config();
}

function api_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function api_request_body(): array
{
    $content = file_get_contents('php://input');
    if ($content === false || $content === '') {
        return [];
    }

    $decoded = json_decode($content, true);
    return is_array($decoded) ? $decoded : [];
}

function api_base64url_encode(string $input): string
{
    return rtrim(strtr(base64_encode($input), '+/', '-_'), '=');
}

function api_base64url_decode(string $input): string
{
    $remainder = strlen($input) % 4;
    if ($remainder > 0) {
        $input .= str_repeat('=', 4 - $remainder);
    }

    return base64_decode(strtr($input, '-_', '+/')) ?: '';
}

function api_issue_token(array $user): string
{
    $config = api_config();
    $header = api_base64url_encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload = api_base64url_encode(json_encode([
        'sub' => (int) $user['id'],
        'username' => $user['username'],
        'rol' => $user['rol'],
        'area' => $user['area'] ?? null,
        'sede' => $user['sede'] ?? null,
        'exp' => time() + 60 * 60 * 24,
    ], JSON_UNESCAPED_UNICODE));

    $signature = hash_hmac('sha256', $header . '.' . $payload, $config['app_key'], true);

    return $header . '.' . $payload . '.' . api_base64url_encode($signature);
}

function api_user_from_token(?string $token): ?array
{
    if ($token === null || $token === '') {
        return null;
    }

    $config = api_config();
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    [$header, $payload, $signature] = $parts;
    $expected = api_base64url_encode(hash_hmac('sha256', $header . '.' . $payload, $config['app_key'], true));

    if (!hash_equals($expected, $signature)) {
        return null;
    }

    $decoded = json_decode(api_base64url_decode($payload), true);
    if (!is_array($decoded) || (int) ($decoded['exp'] ?? 0) < time()) {
        return null;
    }

    return $decoded;
}

function api_bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/Bearer\s+(.+)/i', $header, $matches)) {
        return null;
    }

    return trim($matches[1]);
}

function api_require_auth(): array
{
    $user = api_user_from_token(api_bearer_token());
    if ($user === null) {
        api_json([
            'ok' => false,
            'message' => 'No autorizado.',
        ], 401);
    }

    return $user;
}

function api_is_system_user(array $user): bool
{
    return strtolower((string) ($user['username'] ?? '')) === 'sistemas';
}

function api_is_dashboard_user(array $user): bool
{
    return api_is_system_user($user) || ($user['rol'] ?? '') === 'supervisor';
}

function api_require_system_user(): array
{
    $user = api_require_auth();
    if (!api_is_system_user($user)) {
        api_json([
            'ok' => false,
            'message' => 'No tienes permisos para acceder a este modulo.',
        ], 403);
    }

    return $user;
}

function api_require_dashboard_user(): array
{
    $user = api_require_auth();
    if (!api_is_dashboard_user($user)) {
        api_json([
            'ok' => false,
            'message' => 'No tienes permisos para acceder al dashboard.',
        ], 403);
    }

    return $user;
}

function api_require_exclusive_sistemas(): array
{
    $user = api_require_auth();
    if (strtolower((string) ($user['username'] ?? '')) !== 'sistemas') {
        api_json([
            'ok' => false,
            'message' => 'Acción exclusiva para el Superadmin de Sistemas.',
        ], 403);
    }
    return $user;
}

function api_area_names(array $user): array
{
    $area = trim((string) ($user['area'] ?? ''));
    if ($area === '') {
        return [];
    }

    return array_values(array_filter(array_map('trim', explode(',', $area))));
}

function api_sede_names(array $user): array
{
    $sede = trim((string) ($user['sede'] ?? ''));
    if ($sede === '') {
        return [];
    }

    return array_values(array_filter(array_map('trim', explode(',', $sede))));
}

function api_bind_dynamic_params(mysqli_stmt $stmt, string $types, array $values): void
{
    if ($types === '') {
        return;
    }

    $refs = [];
    foreach ($values as $index => $value) {
        $refs[$index] = &$values[$index];
    }

    array_unshift($refs, $types);
    call_user_func_array([$stmt, 'bind_param'], $refs);
}

function api_handle_cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedOrigins = api_config()['cors']['allowed_origins'] ?? [];

    // Si el origen está en nuestra lista blanca, enviamos la cabecera exacta
    if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    } elseif ($origin !== '') {
        // Para depuración en nubes que filtran orígenes, opcionalmente podrías permitir localhost aquí
        // Pero por ahora, seguiremos siendo estrictos en la comparación para seguridad.
    }

    // Cabeceras comunes para CORS
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Credentials: true');

    // Manejo específico del Preflight (OPTIONS)
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function api_inventory_columns(mysqli $conn): array
{
    static $columns;
    if ($columns !== null) {
        return $columns;
    }

    $result = $conn->query('SHOW COLUMNS FROM inventario');
    $columns = [];
    while ($row = $result->fetch_assoc()) {
        $columns[] = $row['Field'];
    }

    return $columns;
}

function api_inventory_select_expression(mysqli $conn): string
{
    $columns = api_inventory_columns($conn);

    $optional = [
        'nombre_equipo',
        'marca',
        'modelo',
        'serie',
        'registro_invima',
        'periodicidad_mantenimiento',
        'sede_id',
        'area_id',
        'fecha_ingreso',
    ];

    $select = ['i.id'];
    foreach ($optional as $column) {
        if (in_array($column, $columns, true)) {
            $select[] = 'i.' . $column;
        }
    }

    if (in_array('area_id', $columns, true)) {
        $select[] = 'a.nombre_area AS area_nombre';
    }

    return implode(",\n       ", $select);
}
