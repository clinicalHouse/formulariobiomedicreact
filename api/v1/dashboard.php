<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$page = max(1, (int) ($_GET['page'] ?? 1));
$perPage = max(5, min(50, (int) ($_GET['per_page'] ?? 15)));
$offset = ($page - 1) * $perPage;
$estado = trim((string) ($_GET['estado'] ?? ''));
$estado = in_array($estado, ['PENDIENTE', 'COMPLETADO'], true) ? $estado : '';

$allowedOrder = [
    'created_at' => 'f.created_at',
    'username' => 'u.username',
    'nombre_area' => 'a.nombre_area',
    'aseo_rutinario' => 'f.aseo_rutinario',
    'estado' => 'f.estado',
];
$orderBy = $allowedOrder[$_GET['order_by'] ?? 'created_at'] ?? 'f.created_at';
$orderDir = strtoupper((string) ($_GET['order_dir'] ?? 'DESC')) === 'ASC' ? 'ASC' : 'DESC';

$where = [];
$types = '';
$params = [];

if (!api_is_system_user($user)) {
    $areas = api_area_names($user);
    if ($areas === []) {
        api_json([
            'ok' => true,
            'data' => [
                'summary' => [
                    'pendientes' => 0,
                    'completados' => 0,
                    'total' => 0,
                ],
                'table' => [
                    'rows' => [],
                    'page' => $page,
                    'per_page' => $perPage,
                    'total' => 0,
                    'total_pages' => 0,
                ],
            ],
        ]);
    }

    $placeholders = implode(',', array_fill(0, count($areas), '?'));
    $where[] = "a.nombre_area IN ($placeholders)";
    $types .= str_repeat('s', count($areas));
    array_push($params, ...$areas);

    // Filter by sedes if assigned
    $sedes = api_sede_names($user);
    if ($sedes !== []) {
        $sedePlaceholders = implode(',', array_fill(0, count($sedes), '?'));
        $where[] = "s.nombre_sede IN ($sedePlaceholders)";
        $types .= str_repeat('s', count($sedes));
        array_push($params, ...$sedes);
    }
}

if ($estado !== '') {
    $where[] = 'f.estado = ?';
    $types .= 's';
    $params[] = $estado;
}

$whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$summarySql = "SELECT
    SUM(CASE WHEN f.estado = 'PENDIENTE' THEN 1 ELSE 0 END) AS pendientes,
    SUM(CASE WHEN f.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completados,
    COUNT(*) AS total
FROM formulario_parte1 f
JOIN usuarios u ON f.responsable = u.id
LEFT JOIN areas a ON f.area_id = a.id
LEFT JOIN sedes s ON f.sede_id = s.id
$whereSql";

$summaryStmt = $conn->prepare($summarySql);
api_bind_dynamic_params($summaryStmt, $types, $params);
$summaryStmt->execute();
$summary = $summaryStmt->get_result()->fetch_assoc() ?: ['pendientes' => 0, 'completados' => 0, 'total' => 0];
$summaryStmt->close();

$countSql = "SELECT COUNT(*) AS total
FROM formulario_parte1 f
JOIN usuarios u ON f.responsable = u.id
LEFT JOIN areas a ON f.area_id = a.id
LEFT JOIN sedes s ON f.sede_id = s.id
$whereSql";
$countStmt = $conn->prepare($countSql);
api_bind_dynamic_params($countStmt, $types, $params);
$countStmt->execute();
$total = (int) (($countStmt->get_result()->fetch_assoc()['total'] ?? 0));
$countStmt->close();

$listSql = "SELECT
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
ORDER BY $orderBy $orderDir
LIMIT ? OFFSET ?";
$listStmt = $conn->prepare($listSql);
$listParams = $params;
$listTypes = $types . 'ii';
$listParams[] = $perPage;
$listParams[] = $offset;
api_bind_dynamic_params($listStmt, $listTypes, $listParams);
$listStmt->execute();
$result = $listStmt->get_result();

$rows = [];
while ($row = $result->fetch_assoc()) {
    $rows[] = [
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
$listStmt->close();

api_json([
    'ok' => true,
    'data' => [
        'summary' => [
            'pendientes' => (int) ($summary['pendientes'] ?? 0),
            'completados' => (int) ($summary['completados'] ?? 0),
            'total' => (int) ($summary['total'] ?? 0),
        ],
        'table' => [
            'rows' => $rows,
            'page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => $total > 0 ? (int) ceil($total / $perPage) : 0,
        ],
    ],
]);
