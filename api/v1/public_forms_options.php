<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

// Auto-migration: ensure 'sede_areas' table exists
$conn->query("
    CREATE TABLE IF NOT EXISTS sede_areas (
        sede_id INT(11) NOT NULL,
        area_id INT(11) NOT NULL,
        PRIMARY KEY (sede_id, area_id),
        FOREIGN KEY (sede_id) REFERENCES sedes(id) ON DELETE CASCADE,
        FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// Fetch all sedes
$sedesResult = $conn->query('SELECT id, nombre_sede FROM sedes ORDER BY nombre_sede ASC');
$sedes = [];
while ($row = $sedesResult->fetch_assoc()) {
    $sedes[] = [
        'id' => (int) $row['id'],
        'nombre_sede' => $row['nombre_sede'],
        'areas' => [],
    ];
}

// Fetch all areas
$areasResult = $conn->query('SELECT id, nombre_area FROM areas ORDER BY nombre_area ASC');
$areas = [];
while ($row = $areasResult->fetch_assoc()) {
    $areas[] = [
        'id' => (int) $row['id'],
        'nombre_area' => $row['nombre_area'],
    ];
}

// Fetch mappings
$mappingsResult = $conn->query('SELECT sede_id, area_id FROM sede_areas');
$mappings = [];
if ($mappingsResult) {
    while ($row = $mappingsResult->fetch_assoc()) {
        $mappings[] = [
            'sede_id' => (int) $row['sede_id'],
            'area_id' => (int) $row['area_id'],
        ];
    }
}

// Map area IDs to sedes
foreach ($sedes as &$sede) {
    foreach ($mappings as $map) {
        if ($map['sede_id'] === $sede['id']) {
            $sede['areas'][] = $map['area_id'];
        }
    }
}
unset($sede);

api_json([
    'ok' => true,
    'data' => [
        'sedes' => $sedes,
        'areas' => $areas,
    ],
]);
