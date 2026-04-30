<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id > 0) {
        $stmt = $conn->prepare('SELECT id, username, rol, area, created_at FROM usuarios WHERE id = ? LIMIT 1');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $userItem = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$userItem) {
            api_json(['ok' => false, 'message' => 'Usuario no encontrado.'], 404);
        }

        // Si no es sistemas, validar que el usuario pertenece a un área del supervisor
        if (!api_is_system_user($user)) {
            $allowedAreas = api_area_names($user);
            $userArea = trim((string)($userItem['area'] ?? ''));
            // Chequeo simple de área (asumiendo que los operativos solo tienen 1 área principal o coincide con alguna del supervisor)
            $match = false;
            foreach ($allowedAreas as $area) {
                if (str_contains($userArea, $area)) {
                    $match = true;
                    break;
                }
            }
            if (!$match) {
                api_json(['ok' => false, 'message' => 'No tienes permisos para ver este usuario.'], 403);
            }
        }

        api_json([
            'ok' => true,
            'data' => [
                'id' => (int) $userItem['id'],
                'username' => $userItem['username'],
                'rol' => $userItem['rol'],
                'area' => $userItem['area'],
                'created_at' => $userItem['created_at'],
            ],
        ]);
    }

    $whereClauses = [];
    $whereTypes = '';
    $whereParams = [];

    if (!api_is_system_user($user)) {
        $allowedAreas = api_area_names($user);
        if ($allowedAreas === []) {
             api_json(['ok' => true, 'data' => ['items' => [], 'total' => 0]]);
        }
        $placeholders = implode(',', array_fill(0, count($allowedAreas), '?'));
        $whereClauses[] = "area IN ($placeholders)";
        $whereTypes .= str_repeat('s', count($allowedAreas));
        array_push($whereParams, ...$allowedAreas);
    }

    $sql = 'SELECT id, username, rol, area, created_at FROM usuarios';
    if ($whereClauses) {
        $sql .= ' WHERE ' . implode(' AND ', $whereClauses);
    }
    $sql .= ' ORDER BY id ASC';

    $stmt = $conn->prepare($sql);
    if ($whereTypes !== '') {
        api_bind_dynamic_params($stmt, $whereTypes, $whereParams);
    }
    $stmt->execute();
    $result = $stmt->get_result();

    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = [
            'id' => (int) $row['id'],
            'username' => $row['username'],
            'rol' => $row['rol'],
            'area' => $row['area'],
            'created_at' => $row['created_at'],
        ];
    }
    $stmt->close();
    api_json(['ok' => true, 'data' => ['items' => $rows, 'total' => count($rows)]]);
}

if ($method === 'POST') {
    $body = api_request_body();
    $username = trim((string) ($body['username'] ?? ''));
    $password = trim((string) ($body['password'] ?? ''));
    $rol = trim((string) ($body['rol'] ?? 'operativo'));
    $area = trim((string) ($body['area'] ?? ''));

    if ($username === '') {
        api_json(['ok' => false, 'message' => 'El nombre de usuario es obligatorio.'], 422);
    }

    // Operativos no necesitan contraseña (solo llenan formularios con su nombre)
    // Supervisores y admin sí requieren contraseña obligatoria
    $needsPassword = !in_array($rol, ['operativo', 'usuario'], true);
    if ($needsPassword && $password === '') {
        api_json(['ok' => false, 'message' => 'La contraseña es obligatoria para el rol de ' . $rol . '.'], 422);
    }

    // Si el creador es supervisor, forzar rol operativo y validar área
    if (!api_is_system_user($user)) {
        $rol = 'operativo';
        $allowedAreas = api_area_names($user);
        if (!in_array($area, $allowedAreas, true)) {
            api_json(['ok' => false, 'message' => 'Solo puedes crear usuarios para tus áreas asignadas.'], 403);
        }
    }

    // Check for duplicate username
    $checkStmt = $conn->prepare('SELECT id FROM usuarios WHERE username = ? LIMIT 1');
    $checkStmt->bind_param('s', $username);
    $checkStmt->execute();
    if ($checkStmt->get_result()->fetch_assoc()) {
        api_json(['ok' => false, 'message' => 'El nombre de usuario ya esta en uso.'], 409);
    }
    $checkStmt->close();

    // Operativos: contraseña vacía; otros roles: hash bcrypt
    $storedPassword = ($password !== '') ? password_hash($password, PASSWORD_BCRYPT) : '';
    $stmt = $conn->prepare('INSERT INTO usuarios (username, password, rol, area) VALUES (?, ?, ?, ?)');
    $stmt->bind_param('ssss', $username, $storedPassword, $rol, $area);

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Usuario creado correctamente.'], 201);
    } else {
        api_json(['ok' => false, 'message' => 'Error al crear el usuario.'], 500);
    }
}

if ($method === 'PUT') {
    $body = api_request_body();
    $id = (int) ($body['id'] ?? 0);
    $username = trim((string) ($body['username'] ?? ''));
    $password = trim((string) ($body['password'] ?? ''));
    $rol = trim((string) ($body['rol'] ?? ''));
    $area = trim((string) ($body['area'] ?? ''));

    if ($id <= 0) {
        api_json(['ok' => false, 'message' => 'ID invalido.'], 422);
    }

    // PROTECCIÓN DE HIERRO: Solo 'sistemas' puede editar a 'sistemas'
    $targetStmt = $conn->prepare("SELECT username FROM usuarios WHERE id = ? LIMIT 1");
    $targetStmt->bind_param('i', $id);
    $targetStmt->execute();
    $targetUser = $targetStmt->get_result()->fetch_assoc();
    $targetStmt->close();

    if ($targetUser && str_contains(strtolower($targetUser['username']), 'sistemas')) {
        if (strtolower((string)($user['username'] ?? '')) !== 'sistemas') {
            api_json(['ok' => false, 'message' => 'Seguridad: No puedes modificar esta cuenta de sistemas.'], 403);
        }
    }

    // Check for duplicate username excluding current ID
    $checkStmt = $conn->prepare('SELECT id FROM usuarios WHERE username = ? AND id != ? LIMIT 1');
    $checkStmt->bind_param('si', $username, $id);
    $checkStmt->execute();
    if ($checkStmt->get_result()->fetch_assoc()) {
        api_json(['ok' => false, 'message' => 'El nombre de usuario ya esta en uso por otra cuenta.'], 409);
    }
    $checkStmt->close();

    if ($password !== '') {
        $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $conn->prepare('UPDATE usuarios SET username = ?, password = ?, rol = ?, area = ? WHERE id = ?');
        $stmt->bind_param('ssssi', $username, $hashedPassword, $rol, $area, $id);
    } else {
        $stmt = $conn->prepare('UPDATE usuarios SET username = ?, rol = ?, area = ? WHERE id = ?');
        $stmt->bind_param('sssi', $username, $rol, $area, $id);
    }

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Usuario actualizado correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al actualizar el usuario.'], 500);
    }
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
