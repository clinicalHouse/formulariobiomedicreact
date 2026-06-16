<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

// Auto-migration: ensure 'sede' column exists in 'usuarios' table
$checkSedeCol = $conn->query("SHOW COLUMNS FROM usuarios LIKE 'sede'");
if ($checkSedeCol && $checkSedeCol->num_rows === 0) {
    $conn->query("ALTER TABLE usuarios ADD COLUMN sede VARCHAR(255) DEFAULT NULL");
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id > 0) {
        $stmt = $conn->prepare('SELECT id, username, rol, area, sede, created_at FROM usuarios WHERE id = ? LIMIT 1');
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

        // Mapeo inverso BD → Frontend
        $rolMapInv = ['usuario' => 'operativo'];
        $frontRol = $rolMapInv[$userItem['rol']] ?? $userItem['rol'];

        api_json([
            'ok' => true,
            'data' => [
                'id' => (int) $userItem['id'],
                'username' => $userItem['username'],
                'rol' => $frontRol,
                'area' => $userItem['area'],
                'sede' => $userItem['sede'],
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

    $sql = 'SELECT id, username, rol, area, sede, created_at FROM usuarios';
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

    $rolMapInv = ['usuario' => 'operativo'];
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = [
            'id' => (int) $row['id'],
            'username' => $row['username'],
            'rol' => $rolMapInv[$row['rol']] ?? $row['rol'],
            'area' => $row['area'],
            'sede' => $row['sede'],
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
    $sede = trim((string) ($body['sede'] ?? ''));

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

    // === MAPEO FRONTEND → BD ===
    // El frontend usa 'operativo' y 'admin' pero la BD tiene enum('usuario', 'supervisor')
    $rolMap = ['operativo' => 'usuario', 'admin' => 'supervisor'];
    $dbRol = $rolMap[$rol] ?? $rol;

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
    $stmt = $conn->prepare('INSERT INTO usuarios (username, password, rol, area, sede) VALUES (?, ?, ?, ?, ?)');
    $stmt->bind_param('sssss', $username, $storedPassword, $dbRol, $area, $sede);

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
    $sede = trim((string) ($body['sede'] ?? ''));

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

    // === MAPEO FRONTEND → BD ===
    $rolMap = ['operativo' => 'usuario', 'admin' => 'supervisor'];
    $dbRol = $rolMap[$rol] ?? $rol;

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
        $stmt = $conn->prepare('UPDATE usuarios SET username = ?, password = ?, rol = ?, area = ?, sede = ? WHERE id = ?');
        $stmt->bind_param('sssssi', $username, $hashedPassword, $dbRol, $area, $sede, $id);
    } else {
        $stmt = $conn->prepare('UPDATE usuarios SET username = ?, rol = ?, area = ?, sede = ? WHERE id = ?');
        $stmt->bind_param('ssssi', $username, $dbRol, $area, $sede, $id);
    }

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Usuario actualizado correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al actualizar el usuario.'], 500);
    }
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id <= 0) {
        api_json(['ok' => false, 'message' => 'ID invalido.'], 422);
    }

    // Solo superadmin (sistemas) y supervisores pueden borrar
    // Supervisores solo pueden borrar usuarios de sus áreas

    // PROTECCIÓN: No se puede borrar la cuenta de sistemas
    $targetStmt = $conn->prepare("SELECT id, username, rol, area FROM usuarios WHERE id = ? LIMIT 1");
    $targetStmt->bind_param('i', $id);
    $targetStmt->execute();
    $targetUser = $targetStmt->get_result()->fetch_assoc();
    $targetStmt->close();

    if (!$targetUser) {
        api_json(['ok' => false, 'message' => 'Usuario no encontrado.'], 404);
    }

    if (str_contains(strtolower($targetUser['username']), 'sistemas')) {
        api_json(['ok' => false, 'message' => 'Seguridad: No se puede eliminar la cuenta de sistemas.'], 403);
    }

    // Si es supervisor (no sistemas), solo puede borrar usuarios de sus áreas
    if (!api_is_system_user($user)) {
        $allowedAreas = api_area_names($user);
        $userArea = trim((string)($targetUser['area'] ?? ''));
        $match = false;
        foreach ($allowedAreas as $area) {
            if (str_contains($userArea, $area)) {
                $match = true;
                break;
            }
        }
        if (!$match) {
            api_json(['ok' => false, 'message' => 'No tienes permisos para eliminar este usuario.'], 403);
        }
    }

    $stmt = $conn->prepare('DELETE FROM usuarios WHERE id = ?');
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Usuario eliminado correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al eliminar el usuario.'], 500);
    }
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
