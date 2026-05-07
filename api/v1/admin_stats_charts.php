<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// === Filtrado por áreas del supervisor ===
$areaFilter = '';
$areaTypes = '';
$areaParams = [];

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
    $areaFilter = "AND a.nombre_area IN ($placeholders)";
    $areaTypes = str_repeat('s', count($areas));
    $areaParams = $areas;
}

// 1. Distribución por área (para torta)
$sqlArea = "SELECT a.nombre_area AS area, COUNT(*) AS total
    FROM formulario_parte1 f
    LEFT JOIN areas a ON f.area_id = a.id
    WHERE a.nombre_area IS NOT NULL $areaFilter
    GROUP BY a.nombre_area
    ORDER BY total DESC";

$stmtArea = $conn->prepare($sqlArea);
if ($areaParams !== []) {
    api_bind_dynamic_params($stmtArea, $areaTypes, $areaParams);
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
    WHERE 1=1 $areaFilter";

$stmtEstado = $conn->prepare($sqlEstado);
if ($areaParams !== []) {
    api_bind_dynamic_params($stmtEstado, $areaTypes, $areaParams);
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
    WHERE 1=1 $areaFilter
    GROUP BY u.id, u.username
    ORDER BY total DESC
    LIMIT 10";

$stmtTop = $conn->prepare($sqlTop);
if ($areaParams !== []) {
    api_bind_dynamic_params($stmtTop, $areaTypes, $areaParams);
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
