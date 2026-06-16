<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// === Filtrado por áreas y sedes del supervisor ===
$authFilter = '';
$authTypes = '';
$authParams = [];

if (!api_is_system_user($user)) {
    $areas = api_area_names($user);
    if ($areas === []) {
        api_json([
            'ok' => true,
            'data' => [
                'por_area' => [],
                'por_estado' => ['pendientes' => 0, 'completados' => 0],
                'top_responsables' => [],
            ],
        ]);
    }
    $placeholders = implode(',', array_fill(0, count($areas), '?'));
    $authFilter = "AND a.nombre_area IN ($placeholders)";
    $authTypes = str_repeat('s', count($areas));
    $authParams = $areas;

    $sedes = api_sede_names($user);
    if ($sedes !== []) {
        $sedePlaceholders = implode(',', array_fill(0, count($sedes), '?'));
        $authFilter .= " AND s.nombre_sede IN ($sedePlaceholders)";
        $authTypes .= str_repeat('s', count($sedes));
        $authParams = array_merge($authParams, $sedes);
    }
}

// 1. Distribución por área (para torta)
$sqlArea = "SELECT a.nombre_area AS area, COUNT(*) AS total
    FROM formulario_parte1 f
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    WHERE a.nombre_area IS NOT NULL $authFilter
    GROUP BY a.nombre_area
    ORDER BY total DESC";

$stmtArea = $conn->prepare($sqlArea);
if ($authParams !== []) {
    api_bind_dynamic_params($stmtArea, $authTypes, $authParams);
}
$stmtArea->execute();
$resultArea = $stmtArea->get_result();

$porArea = [];
while ($row = $resultArea->fetch_assoc()) {
    $porArea[] = [
        'area' => $row['area'],
        'total' => (int) $row['total'],
    ];
}
$stmtArea->close();

// 2. Distribución por estado (para torta)
$sqlEstado = "SELECT
    SUM(CASE WHEN f.estado = 'PENDIENTE' THEN 1 ELSE 0 END) AS pendientes,
    SUM(CASE WHEN f.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completados
    FROM formulario_parte1 f
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    WHERE 1=1 $authFilter";

$stmtEstado = $conn->prepare($sqlEstado);
if ($authParams !== []) {
    api_bind_dynamic_params($stmtEstado, $authTypes, $authParams);
}
$stmtEstado->execute();
$estadoRow = $stmtEstado->get_result()->fetch_assoc();
$stmtEstado->close();

$porEstado = [
    'pendientes' => (int) ($estadoRow['pendientes'] ?? 0),
    'completados' => (int) ($estadoRow['completados'] ?? 0),
];

// 3. Top 10 responsables que más cumplen
$sqlTop = "SELECT u.username, COUNT(*) AS total,
    SUM(CASE WHEN f.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completados
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    WHERE 1=1 $authFilter
    GROUP BY u.id, u.username
    ORDER BY total DESC
    LIMIT 10";

$stmtTop = $conn->prepare($sqlTop);
if ($authParams !== []) {
    api_bind_dynamic_params($stmtTop, $authTypes, $authParams);
}
$stmtTop->execute();
$resultTop = $stmtTop->get_result();

$topResponsables = [];
while ($row = $resultTop->fetch_assoc()) {
    $topResponsables[] = [
        'username' => $row['username'],
        'total' => (int) $row['total'],
        'completados' => (int) $row['completados'],
    ];
}
$stmtTop->close();

api_json([
    'ok' => true,
    'data' => [
        'por_area' => $porArea,
        'por_estado' => $porEstado,
        'top_responsables' => $topResponsables,
    ],
]);
