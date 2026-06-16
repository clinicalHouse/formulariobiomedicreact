<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

api_handle_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$body = api_request_body();
$username = trim((string) ($body['username'] ?? ''));
$password = trim((string) ($body['password'] ?? ''));
$config = api_config();

if ($username === '' || $password === '') {
    api_json(['ok' => false, 'message' => 'Usuario y contrasena son obligatorios.'], 422);
}

if (
    $config['app_env'] === 'local' &&
    $username === $config['local_demo']['username'] &&
    $password === $config['local_demo']['password']
) {
    $demoUser = [
        'id' => 999999,
        'username' => $config['local_demo']['username'],
        'rol' => $config['local_demo']['role'],
        'area' => $config['local_demo']['area'],
        'sede' => '',
    ];

    api_json([
        'ok' => true,
        'token' => api_issue_token($demoUser),
        'user' => $demoUser,
    ]);
}

$stmt = $conn->prepare('SELECT id, username, rol, area, sede, password FROM usuarios WHERE username = ? LIMIT 1');
$stmt->bind_param('s', $username);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();
$stmt->close();

if (!$user || !password_verify($password, $user['password'])) {
    api_json(['ok' => false, 'message' => 'Credenciales invalidas.'], 401);
}

$token = api_issue_token($user);

api_json([
    'ok' => true,
    'token' => $token,
    'user' => [
        'id' => (int) $user['id'],
        'username' => $user['username'],
        'rol' => $user['rol'],
        'area' => $user['area'],
        'sede' => $user['sede'],
    ],
]);
