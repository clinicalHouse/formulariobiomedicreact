<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
api_require_exclusive_sistemas();

// Auto-migration: ensure 'solicitudes_restablecimiento' table exists
$conn->query("
    CREATE TABLE IF NOT EXISTS solicitudes_restablecimiento (
        id INT(11) AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT(11) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        estado ENUM('PENDIENTE', 'RESUELTO') DEFAULT 'PENDIENTE',
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// 1. Usuarios por rol
$rolesStmt = $conn->query("SELECT rol, COUNT(*) as total FROM usuarios GROUP BY rol");
$roles = [];
while ($row = $rolesStmt->fetch_assoc()) {
    $roles[] = $row;
}

// 2. Conteo de entidades maestras
$countUsers = (int)$conn->query("SELECT COUNT(*) FROM usuarios")->fetch_row()[0];
$countSedes = (int)$conn->query("SELECT COUNT(*) FROM sedes")->fetch_row()[0];
$countAreas = (int)$conn->query("SELECT COUNT(*) FROM areas")->fetch_row()[0];

// 3. Actividad de formularios (últimos 30 días)
$activityStmt = $conn->query("
    SELECT DATE(fecha) as dia, COUNT(*) as total 
    FROM formulario_parte1 
    WHERE fecha >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    GROUP BY DATE(fecha)
    ORDER BY dia ASC
");
$chartData = [];
while ($row = $activityStmt->fetch_assoc()) {
    $chartData[] = $row;
}

// 4. Últimos formularios completados
$recentStmt = $conn->query("
    SELECT f.id, f.fecha, u.username, a.nombre_area, s.nombre_sede
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    LEFT JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    ORDER BY f.created_at DESC
    LIMIT 10
");
$recent = [];
while ($row = $recentStmt->fetch_assoc()) {
    $recent[] = $row;
}

// 5. Solicitudes de restablecimiento pendientes
$resetsStmt = $conn->query("
    SELECT r.id, u.id AS usuario_id, u.username, u.rol, u.area, r.created_at
    FROM solicitudes_restablecimiento r
    JOIN usuarios u ON r.usuario_id = u.id
    WHERE r.estado = 'PENDIENTE'
    ORDER BY r.created_at DESC
");
$pendingResets = [];
while ($row = $resetsStmt->fetch_assoc()) {
    $pendingResets[] = [
        'id' => (int) $row['id'],
        'usuario_id' => (int) $row['usuario_id'],
        'username' => $row['username'],
        'rol' => $row['rol'],
        'area' => $row['area'],
        'created_at' => $row['created_at'],
    ];
}

api_json([
    'ok' => true,
    'data' => [
        'kpis' => [
            'total_usuarios' => $countUsers,
            'total_sedes' => $countSedes,
            'total_areas' => $countAreas,
            'usuarios_por_rol' => $roles
        ],
        'chart' => $chartData,
        'recent_activity' => $recent,
        'pending_resets' => $pendingResets
    ]
]);
