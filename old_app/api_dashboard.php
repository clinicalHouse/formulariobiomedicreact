<?php
// api_dashboard.php
// Endpoints seguros para el dashboard (JSON)

declare(strict_types=1);
session_start();
require_once __DIR__ . '/conexion.php';

header('Content-Type: application/json; charset=utf-8');

function json_error(string $msg, int $code = 400): void {
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

// --- Acciones soportadas ---
// GET  ?action=counts
// GET  ?action=list&page=1&per_page=20&order_by=fecha&order_dir=DESC&estado=PENDIENTE
// POST ?action=mark_reviewed {id, csrf}
// GET  ?action=user_areas
// GET  ?action=all_areas

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? ($_POST['action'] ?? '');

if ($action === 'counts') {
    $sqlPend = "SELECT COUNT(*) c FROM formulario_parte1 WHERE estado='PENDIENTE'";
    $sqlRev  = "SELECT COUNT(*) c FROM formulario_parte1 WHERE estado='REVISADO'";
    $pend = $GLOBALS['conn']->query($sqlPend);
    $rev  = $GLOBALS['conn']->query($sqlRev);
    if (!$pend || !$rev) json_error('Error al contar registros', 500);

    echo json_encode([
        'ok' => true,
        'data' => [
            'pendientes' => (int)$pend->fetch_assoc()['c'],
            'revisados'   => (int)$rev->fetch_assoc()['c'],
        ]
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'list') {
    $page     = filter_input(INPUT_GET, 'page', FILTER_VALIDATE_INT) ?: 1;
    $perPage  = filter_input(INPUT_GET, 'per_page', FILTER_VALIDATE_INT) ?: 20;
    $perPage  = max(5, min(100, $perPage));
    $offset   = ($page - 1) * $perPage;

    $allowedOrder = [
        'fecha'        => 'f.fecha',
        'responsable'  => 'u.username',
        'area'         => 'a.nombre_area',
        'turno'        => 'f.aseo_rutinario',
        'estado'       => 'f.estado',
        'created_at'   => 'f.created_at'
    ];
    $orderByParam = $_GET['order_by'] ?? 'fecha';
    $orderBy = $allowedOrder[$orderByParam] ?? $allowedOrder['fecha'];

    $orderDir = strtoupper($_GET['order_dir'] ?? 'DESC');
    $orderDir = $orderDir === 'ASC' ? 'ASC' : 'DESC';

    $estado = $_GET['estado'] ?? '';
    $estado = in_array($estado, ['PENDIENTE','REVISADO'], true) ? $estado : '';

    $sqlBase = "FROM formulario_parte1 f
                JOIN usuarios u ON f.responsable = u.id
                JOIN areas a    ON f.area_id = a.id
                WHERE 1=1";

    $params = [];
    $types  = '';

    if ($estado !== '') {
        $sqlBase .= " AND f.estado = ?";
        $params[] = $estado;
        $types   .= 's';
    }

    $qTotal = "SELECT COUNT(*) t " . $sqlBase;
    $stmtT  = $conn->prepare($qTotal);
    if ($types) { $stmtT->bind_param($types, ...$params); }
    $stmtT->execute();
    $total = (int)$stmtT->get_result()->fetch_assoc()['t'];
    $stmtT->close();

    $qList = "SELECT f.id, f.fecha, f.aseo_rutinario AS turno, f.estado,
                     u.username AS responsable, a.nombre_area AS area
              $sqlBase
              ORDER BY $orderBy $orderDir
              LIMIT ? OFFSET ?";
    $stmtL = $conn->prepare($qList);
    $paramsBind = $params;
    $typesBind  = $types . 'ii';
    $paramsBind[] = $perPage;
    $paramsBind[] = $offset;
    $stmtL->bind_param($typesBind, ...$paramsBind);
    $stmtL->execute();
    $res = $stmtL->get_result();

    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $rows[] = [
            'id'           => (int)$r['id'],
            'fecha'        => $r['fecha'],
            'responsable'  => $r['responsable'],
            'area'         => $r['area'],
            'turno'        => $r['turno'],
            'estado'       => $r['estado'],
        ];
    }
    $stmtL->close();

    echo json_encode([
        'ok' => true,
        'data' => [
            'page'        => $page,
            'per_page'    => $perPage,
            'total'       => $total,
            'total_pages' => (int)ceil($total / $perPage),
            'rows'        => $rows,
        ]
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'mark_reviewed' && $method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $csrf  = $input['csrf'] ?? '';
    if (!hash_equals($_SESSION['csrf_token'] ?? '', $csrf)) {
        json_error('Token CSRF inválido', 403);
    }

    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) json_error('ID inválido');

    $stmt = $conn->prepare("UPDATE formulario_parte1 SET estado='REVISADO' WHERE id=?");
    $stmt->bind_param('i', $id);
    if (!$stmt->execute()) {
        json_error('No se pudo actualizar el estado', 500);
    }
    $stmt->close();

    echo json_encode(['ok' => true, 'message' => 'Marcado como revisado'], JSON_UNESCAPED_UNICODE);
    exit;
}

// ----- NUEVO ENDPOINT: Áreas asignadas al usuario -----
if ($action === 'user_areas') {
    $user_id = $_SESSION['user_id'] ?? ($_GET['user_id'] ?? 0);
    if (!$user_id) json_error('Usuario no autenticado', 401);

    $stmt = $conn->prepare("SELECT area FROM usuarios WHERE id=?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res->fetch_assoc();

    $areas_array = !empty($user['area']) ? array_map('trim', explode(',', $user['area'])) : [];
    echo json_encode([
        'ok' => true,
        'data' => [
            'areas' => $areas_array
        ]
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// ----- NUEVO ENDPOINT: Todas las áreas del sistema -----
if ($action === 'all_areas') {
    $res = $conn->query("SELECT nombre_area FROM areas");
    $areas = [];
    while ($row = $res->fetch_assoc()) {
        $areas[] = $row['nombre_area'];
    }
    echo json_encode([
        'ok' => true,
        'data' => [
            'areas' => $areas
        ]
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

json_error('Acción no soportada', 404);
?>
