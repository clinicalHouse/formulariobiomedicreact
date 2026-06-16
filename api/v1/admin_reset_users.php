<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $query = trim((string) ($_GET['query'] ?? ''));
    $queryLike = '%' . $query . '%';

    $where = ['u.username LIKE ?'];
    $types = 's';
    $params = [$queryLike];

    if (!api_is_system_user($user)) {
        $areas = api_area_names($user);
        if ($areas === []) {
            api_json(['ok' => true, 'data' => ['items' => []]]);
        }

        $placeholders = implode(',', array_fill(0, count($areas), '?'));
        $where[] = "u.area IN ($placeholders)";
        $types .= str_repeat('s', count($areas));
        array_push($params, ...$areas);
    }

    $sql = 'SELECT u.id, u.username, u.rol, u.area FROM usuarios u WHERE ' . implode(' AND ', $where) . ' ORDER BY u.username LIMIT 30';
    $stmt = $conn->prepare($sql);
    api_bind_dynamic_params($stmt, $types, $params);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    while ($row = $result->fetch_assoc()) {
        $items[] = [
            'id' => (int) $row['id'],
            'username' => $row['username'],
            'rol' => $row['rol'],
            'area' => $row['area'],
        ];
    }
    $stmt->close();

    api_json([
        'ok' => true,
        'data' => [
            'items' => $items,
        ],
    ]);
}

if ($method === 'PUT') {
    $body = api_request_body();
    $userId = (int) ($body['user_id'] ?? 0);
    $newUsername = trim((string) ($body['new_username'] ?? ''));
    $newPassword = trim((string) ($body['new_password'] ?? ''));

    if ($userId <= 0) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar un usuario valido.'], 422);
    }

    // PROTECCIÓN ESPECIAL: Solo 'sistemas' puede tocar a 'sistemas'
    $targetStmt = $conn->prepare("SELECT username FROM usuarios WHERE id = ? LIMIT 1");
    $targetStmt->bind_param('i', $userId);
    $targetStmt->execute();
    $targetUser = $targetStmt->get_result()->fetch_assoc();
    $targetStmt->close();

    if ($targetUser && strtolower($targetUser['username']) === 'sistemas') {
        if (strtolower((string)($user['username'] ?? '')) !== 'sistemas') {
            api_json(['ok' => false, 'message' => 'Solo el Superadmin puede modificar esta cuenta protegida.'], 403);
        }
    }

    $scopeWhere = 'id = ?';
    $scopeTypes = 'i';
    $scopeParams = [$userId];

    if (!api_is_system_user($user)) {
        $areas = api_area_names($user);
        if ($areas === []) {
            api_json(['ok' => false, 'message' => 'No tienes alcance para actualizar usuarios.'], 403);
        }
        $placeholders = implode(',', array_fill(0, count($areas), '?'));
        $scopeWhere .= " AND area IN ($placeholders)";
        $scopeTypes .= str_repeat('s', count($areas));
        array_push($scopeParams, ...$areas);
    }

    $scopeStmt = $conn->prepare("SELECT id FROM usuarios WHERE $scopeWhere LIMIT 1");
    api_bind_dynamic_params($scopeStmt, $scopeTypes, $scopeParams);
    $scopeStmt->execute();
    $canUpdate = $scopeStmt->get_result()->fetch_assoc();
    $scopeStmt->close();

    if (!$canUpdate) {
        api_json(['ok' => false, 'message' => 'No tienes permisos para actualizar este usuario.'], 403);
    }

    if ($newUsername !== '') {
        $dupStmt = $conn->prepare('SELECT id FROM usuarios WHERE username = ? AND id != ? LIMIT 1');
        $dupStmt->bind_param('si', $newUsername, $userId);
        $dupStmt->execute();
        $duplicate = $dupStmt->get_result()->fetch_assoc();
        $dupStmt->close();

        if ($duplicate) {
            api_json(['ok' => false, 'message' => 'El nombre de usuario ya esta en uso.'], 409);
        }

        $updateUserStmt = $conn->prepare('UPDATE usuarios SET username = ? WHERE id = ?');
        $updateUserStmt->bind_param('si', $newUsername, $userId);
        $updateUserStmt->execute();
        $updateUserStmt->close();
    }

    if ($newPassword !== '') {
        $hashedPassword = password_hash($newPassword, PASSWORD_BCRYPT);
        $updatePassStmt = $conn->prepare('UPDATE usuarios SET password = ? WHERE id = ?');
        $updatePassStmt->bind_param('si', $hashedPassword, $userId);
        $updatePassStmt->execute();
        $updatePassStmt->close();

        // Resolver cualquier solicitud de restablecimiento pendiente de este usuario
        $resolveStmt = $conn->prepare("UPDATE solicitudes_restablecimiento SET estado = 'RESUELTO' WHERE usuario_id = ? AND estado = 'PENDIENTE'");
        $resolveStmt->bind_param('i', $userId);
        $resolveStmt->execute();
        $resolveStmt->close();
    }

    api_json([
        'ok' => true,
        'message' => 'Datos actualizados exitosamente.',
    ]);
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
