<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$sedes = $conn->query('SELECT id, nombre_sede FROM sedes ORDER BY nombre_sede ASC')->fetch_all(MYSQLI_ASSOC);
$areas = $conn->query('SELECT id, nombre_area FROM areas ORDER BY nombre_area ASC')->fetch_all(MYSQLI_ASSOC);

api_json([
    'ok' => true,
    'data' => [
        'sedes' => array_map(static fn(array $row) => [
            'id' => (int) $row['id'],
            'nombre_sede' => $row['nombre_sede'],
        ], $sedes),
        'areas' => array_map(static fn(array $row) => [
            'id' => (int) $row['id'],
            'nombre_area' => $row['nombre_area'],
        ], $areas),
    ],
]);
