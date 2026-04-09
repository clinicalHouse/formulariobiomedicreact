<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$userId = (int) ($user['sub'] ?? 0);

if ($userId <= 0) {
    api_json(['ok' => false, 'message' => 'Usuario no identificado.'], 401);
}

$stmt = $conn->prepare('SELECT id, ruta_firma, created_at FROM firmas WHERE usuario_id = ? ORDER BY created_at DESC');
$stmt->bind_param('i', $userId);
$stmt->execute();
$result = $stmt->get_result();

$items = [];
while ($row = $result->fetch_assoc()) {
    $items[] = [
        'id' => (int) $row['id'],
        'ruta_firma' => $row['ruta_firma'],
        'created_at' => $row['created_at'],
    ];
}
$stmt->close();

api_json([
    'ok' => true,
    'data' => [
        'items' => $items,
        'total' => count($items),
    ],
]);
