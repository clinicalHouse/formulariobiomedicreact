<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
api_require_auth();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Método no permitido.'], 405);
}

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$page = max(1, (int) ($_GET['page'] ?? 1));
$perPage = max(1, min(100, (int) ($_GET['per_page'] ?? 20)));
$offset = ($page - 1) * $perPage;

$select = api_inventory_select_expression($conn);
$columns = api_inventory_columns($conn);
$joins = in_array('area_id', $columns, true) ? ' LEFT JOIN areas a ON a.id = i.area_id ' : '';

if ($id > 0) {
    $sql = "SELECT
       $select
    FROM inventario i
    $joins
    WHERE i.id = ?
    LIMIT 1";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $item = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$item) {
        api_json(['ok' => false, 'message' => 'Equipo no encontrado.'], 404);
    }

    api_json([
        'ok' => true,
        'data' => $item,
    ]);
}

$countResult = $conn->query('SELECT COUNT(*) AS total FROM inventario');
$total = (int) $countResult->fetch_assoc()['total'];

$sql = "SELECT
       $select
    FROM inventario i
    $joins
    ORDER BY i.id DESC
    LIMIT ? OFFSET ?";

$stmt = $conn->prepare($sql);
$stmt->bind_param('ii', $perPage, $offset);
$stmt->execute();
$result = $stmt->get_result();

$items = [];
while ($row = $result->fetch_assoc()) {
    $items[] = $row;
}
$stmt->close();

api_json([
    'ok' => true,
    'data' => [
        'items' => $items,
        'pagination' => [
            'page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => (int) ceil($total / $perPage),
        ],
    ],
]);
