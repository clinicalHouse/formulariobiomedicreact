<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// --- Parámetros de paginación ---
$page  = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(100, max(1, (int) ($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;

// --- Parámetros de ordenamiento ---
$columnas_permitidas = ['fecha', 'created_at'];
$orden_columna = in_array($_GET['orden_columna'] ?? '', $columnas_permitidas, true)
    ? $_GET['orden_columna']
    : 'created_at';
$orden_direccion = ($_GET['orden_direccion'] ?? '') === 'ASC' ? 'ASC' : 'DESC';

// --- Construcción dinámica de WHERE ---
$whereParts = [];
$types  = '';
$params = [];

// Filtro: fecha
$fecha = trim((string) ($_GET['fecha'] ?? ''));
if ($fecha !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
    $whereParts[] = 'f.fecha = ?';
    $types .= 's';
    $params[] = $fecha;
}

// Filtro: turno
$turno = trim((string) ($_GET['turno'] ?? ''));
if (in_array($turno, ['AM', 'PM'], true)) {
    $whereParts[] = 'f.aseo_rutinario = ?';
    $types .= 's';
    $params[] = $turno;
}

// Filtro: area (por ID)
$area_id = (int) ($_GET['area'] ?? 0);
if ($area_id > 0) {
    $whereParts[] = 'a.id = ?';
    $types .= 'i';
    $params[] = $area_id;
}

// Filtro: responsable (búsqueda parcial por nombre)
$responsable = trim((string) ($_GET['responsable'] ?? ''));
if ($responsable !== '') {
    $whereParts[] = 'u.username LIKE ?';
    $types .= 's';
    $params[] = '%' . $responsable . '%';
}

// Filtrado por áreas asignadas para supervisores
if (!api_is_system_user($user)) {
    $areas = api_area_names($user);
    if ($areas !== []) {
        $placeholders = implode(',', array_fill(0, count($areas), '?'));
        $whereParts[] = "a.nombre_area IN ($placeholders)";
        $types .= str_repeat('s', count($areas));
        array_push($params, ...$areas);
    } else {
        // Sin áreas asignadas → sin acceso
        api_json([
            'ok' => true,
            'data' => [
                'items' => [],
                'pagination' => ['total' => 0, 'page' => $page, 'limit' => $limit, 'pages' => 0],
                'areas' => [],
            ],
        ]);
    }

    // Filtro por sedes asignadas si existen
    $sedes = api_sede_names($user);
    if ($sedes !== []) {
        $sedePlaceholders = implode(',', array_fill(0, count($sedes), '?'));
        $whereParts[] = "s.nombre_sede IN ($sedePlaceholders)";
        $types .= str_repeat('s', count($sedes));
        array_push($params, ...$sedes);
    }
}

$fromClause = "FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id";

$whereSql = $whereParts !== [] ? 'WHERE ' . implode(' AND ', $whereParts) : '';

// --- Conteo total ---
$countSql = "SELECT COUNT(*) AS total $fromClause $whereSql";
$stmtCount = $conn->prepare($countSql);
if ($params !== []) {
    api_bind_dynamic_params($stmtCount, $types, $params);
}
$stmtCount->execute();
$total = (int) $stmtCount->get_result()->fetch_assoc()['total'];
$stmtCount->close();

$totalPages = $total > 0 ? (int) ceil($total / $limit) : 0;

// --- Consulta principal ---
$selectSql = "SELECT f.fecha, f.aseo_rutinario AS turno, a.nombre_area, u.username, f.created_at
    $fromClause
    $whereSql
    ORDER BY f.$orden_columna $orden_direccion
    LIMIT ? OFFSET ?";

$paramsFinal = $params;
$typesFinal  = $types . 'ii';
$paramsFinal[] = $limit;
$paramsFinal[] = $offset;

$stmt = $conn->prepare($selectSql);
api_bind_dynamic_params($stmt, $typesFinal, $paramsFinal);
$stmt->execute();
$result = $stmt->get_result();

$items = [];
while ($row = $result->fetch_assoc()) {
    $items[] = [
        'fecha'       => $row['fecha'],
        'turno'       => $row['turno'],
        'area'        => $row['nombre_area'],
        'responsable' => $row['username'],
        'created_at'  => $row['created_at'],
    ];
}
$stmt->close();

// --- Lista de áreas para filtros del frontend ---
if (api_is_system_user($user)) {
    $areasResult = $conn->query('SELECT id, nombre_area FROM areas ORDER BY nombre_area ASC');
} else {
    $userAreas = api_area_names($user);
    if ($userAreas !== []) {
        $ph = implode(',', array_fill(0, count($userAreas), '?'));
        $areasStmt = $conn->prepare("SELECT id, nombre_area FROM areas WHERE nombre_area IN ($ph) ORDER BY nombre_area ASC");
        api_bind_dynamic_params($areasStmt, str_repeat('s', count($userAreas)), $userAreas);
        $areasStmt->execute();
        $areasResult = $areasStmt->get_result();
    } else {
        $areasResult = null;
    }
}

$areasList = [];
if ($areasResult) {
    while ($aRow = $areasResult->fetch_assoc()) {
        $areasList[] = ['id' => (int) $aRow['id'], 'nombre' => $aRow['nombre_area']];
    }
}

api_json([
    'ok' => true,
    'data' => [
        'items' => $items,
        'pagination' => [
            'total' => $total,
            'page'  => $page,
            'limit' => $limit,
            'pages' => $totalPages,
        ],
        'areas' => $areasList,
    ],
]);
