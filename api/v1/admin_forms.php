<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id > 0) {
        // Fetch single form detail
        $sql = "SELECT
            f.id,
            f.fecha,
            f.created_at,
            f.aseo_rutinario,
            f.estado,
            f.supervisor_firma,
            f.supervisor_observaciones,
            u.username AS responsable_nombre,
            u.id AS responsable_id,
            a.nombre_area,
            a.id AS area_id,
            s.nombre_sede,
            s.id AS sede_id
        FROM formulario_parte1 f
        JOIN usuarios u ON f.responsable = u.id
        LEFT JOIN areas a ON f.area_id = a.id
        LEFT JOIN sedes s ON f.sede_id = s.id
        WHERE f.id = ?
        LIMIT 1";

        $stmt = $conn->prepare($sql);
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $item = $result->fetch_assoc();
        $stmt->close();

        if (!$item) {
            api_json(['ok' => false, 'message' => 'Formulario no encontrado.'], 404);
        }

        api_json([
            'ok' => true,
            'data' => [
                'id' => (int) $item['id'],
                'fecha' => $item['fecha'],
                'created_at' => $item['created_at'],
                'turno' => $item['aseo_rutinario'],
                'estado' => $item['estado'],
                'supervisor_firma' => $item['supervisor_firma'],
                'supervisor_observaciones' => $item['supervisor_observaciones'],
                'responsable' => [
                    'id' => (int) $item['responsable_id'],
                    'nombre' => $item['responsable_nombre'],
                ],
                'area' => [
                    'id' => (int) $item['area_id'],
                    'nombre' => $item['nombre_area'],
                ],
                'sede' => [
                    'id' => (int) $item['sede_id'],
                    'nombre' => $item['nombre_sede'],
                ],
            ],
        ]);
    }

    // Existing list logic
    $estado = trim((string) ($_GET['estado'] ?? ''));
    $estado = in_array($estado, ['PENDIENTE', 'COMPLETADO'], true) ? $estado : '';
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $limit = max(1, min(100, (int) ($_GET['limit'] ?? 15)));
    $offset = ($page - 1) * $limit;

    $whereSqlArr = [];
    $types = '';
    $params = [];

    if ($estado !== '') {
        $whereSqlArr[] = 'f.estado = ?';
        $types .= 's';
        $params[] = $estado;
    }

    // Role-based filtering for supervisors
    if (!api_is_system_user($user)) {
        $areas = api_area_names($user);
        if ($areas !== []) {
            $placeholders = implode(',', array_fill(0, count($areas), '?'));
            $whereSqlArr[] = "a.nombre_area IN ($placeholders)";
            $types .= str_repeat('s', count($areas));
            array_push($params, ...$areas);
        } else {
            // No areas assigned means no access to list if not system
            api_json(['ok' => true, 'data' => ['items' => [], 'total' => 0, 'pagination' => ['total' => 0, 'page' => 1, 'limit' => $limit, 'pages' => 0]]]);
        }

        // Sede filtering if assigned
        $sedes = api_sede_names($user);
        if ($sedes !== []) {
            $sedePlaceholders = implode(',', array_fill(0, count($sedes), '?'));
            $whereSqlArr[] = "s.nombre_sede IN ($sedePlaceholders)";
            $types .= str_repeat('s', count($sedes));
            array_push($params, ...$sedes);
        }
    }

    $whereSql = $whereSqlArr ? 'WHERE ' . implode(' AND ', $whereSqlArr) : '';

    // Count total records for pagination
    $countSql = "SELECT COUNT(*) AS cnt
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    $whereSql";

    $countStmt = $conn->prepare($countSql);
    if ($params) {
        api_bind_dynamic_params($countStmt, $types, $params);
    }
    $countStmt->execute();
    $totalRows = (int) $countStmt->get_result()->fetch_assoc()['cnt'];
    $countStmt->close();

    $totalPages = $totalRows > 0 ? (int) ceil($totalRows / $limit) : 0;

    $sql = "SELECT
        f.id,
        f.fecha,
        f.created_at,
        f.aseo_rutinario,
        f.estado,
        u.username,
        a.nombre_area,
        s.nombre_sede,
        f.supervisor_observaciones
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    $whereSql
    ORDER BY f.created_at DESC
    LIMIT ? OFFSET ?";

    $paginatedTypes = $types . 'ii';
    $paginatedParams = array_merge($params, [$limit, $offset]);

    $stmt = $conn->prepare($sql);
    api_bind_dynamic_params($stmt, $paginatedTypes, $paginatedParams);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    while ($row = $result->fetch_assoc()) {
        $items[] = [
            'id' => (int) $row['id'],
            'fecha' => $row['fecha'],
            'created_at' => $row['created_at'],
            'responsable' => $row['username'],
            'area' => $row['nombre_area'],
            'sede' => $row['nombre_sede'],
            'turno' => $row['aseo_rutinario'],
            'estado' => $row['estado'],
            'observaciones' => $row['supervisor_observaciones'],
        ];
    }
    $stmt->close();

    api_json([
        'ok' => true,
        'data' => [
            'items' => $items,
            'total' => $totalRows,
            'pagination' => [
                'total' => $totalRows,
                'page' => $page,
                'limit' => $limit,
                'pages' => $totalPages,
            ],
        ],
    ]);
}

if ($method === 'PUT') {
    $body = api_request_body();
    $id = (int) ($body['id'] ?? 0);
    $estado = trim((string) ($body['estado'] ?? ''));
    $observaciones = trim((string) ($body['observaciones'] ?? ''));
    $firma = trim((string) ($body['firma'] ?? ''));

    if ($id <= 0) {
        api_json(['ok' => false, 'message' => 'ID invalido.'], 422);
    }

    if (!in_array($estado, ['PENDIENTE', 'COMPLETADO'], true)) {
        api_json(['ok' => false, 'message' => 'Estado invalido.'], 422);
    }

    $stmt = $conn->prepare('UPDATE formulario_parte1 SET estado = ?, supervisor_observaciones = ?, supervisor_firma = ? WHERE id = ?');
    $stmt->bind_param('sssi', $estado, $observaciones, $firma, $id);
    
    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Formulario actualizado correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al actualizar el formulario.'], 500);
    }
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
