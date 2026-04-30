<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// GET: supervisores y sistemas pueden leer áreas (necesario para crear usuarios)
// POST: solo sistemas puede crear áreas nuevas
if ($method === 'GET') {
    $user = api_require_dashboard_user();
} else {
    $user = api_require_system_user();
}
if ($method === 'GET') {
    $result = $conn->query('SELECT id, nombre_area FROM areas ORDER BY id ASC');
    $rows = [];

    while ($row = $result->fetch_assoc()) {
        $rows[] = [
            'id' => (int) $row['id'],
            'nombre_area' => $row['nombre_area'],
        ];
    }

    api_json([
        'ok' => true,
        'data' => [
            'items' => $rows,
            'total' => count($rows),
        ],
    ]);
}

if ($method === 'POST') {
    $body = api_request_body();
    $nombreArea = trim((string) ($body['nombre_area'] ?? ''));

    if ($nombreArea === '') {
        api_json(['ok' => false, 'message' => 'El nombre del area es obligatorio.'], 422);
    }

    $checkStmt = $conn->prepare('SELECT id FROM areas WHERE nombre_area = ? LIMIT 1');
    $checkStmt->bind_param('s', $nombreArea);
    $checkStmt->execute();
    $existing = $checkStmt->get_result()->fetch_assoc();
    $checkStmt->close();

    if ($existing) {
      api_json(['ok' => false, 'message' => 'Esa area ya existe.'], 409);
    }

    $stmt = $conn->prepare('INSERT INTO areas (nombre_area) VALUES (?)');
    $stmt->bind_param('s', $nombreArea);
    $stmt->execute();
    $newId = $stmt->insert_id;
    $stmt->close();

    api_json([
        'ok' => true,
        'message' => 'Area creada correctamente.',
        'data' => [
            'id' => (int) $newId,
            'nombre_area' => $nombreArea,
        ],
    ], 201);
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
