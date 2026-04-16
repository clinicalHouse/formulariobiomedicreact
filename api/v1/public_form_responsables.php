<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$query = trim((string) ($_GET['query'] ?? ''));
if ($query === '') {
    api_json(['ok' => true, 'data' => ['items' => []]]);
}

$queryLike = '%' . $query . '%';
$stmt = $conn->prepare("SELECT id, username, area FROM usuarios WHERE rol = 'usuario' AND username LIKE ? ORDER BY username LIMIT 12");
$stmt->bind_param('s', $queryLike);
$stmt->execute();
$result = $stmt->get_result();

$items = [];
while ($row = $result->fetch_assoc()) {
    $items[] = [
        'id' => (int) $row['id'],
        'username' => $row['username'],
        'area' => $row['area'] ?? '',
    ];
}
$stmt->close();

api_json([
    'ok' => true,
    'data' => [
        'items' => $items,
    ],
]);
