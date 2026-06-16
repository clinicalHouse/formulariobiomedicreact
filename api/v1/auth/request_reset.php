<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

api_handle_cors();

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

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$body = api_request_body();
$username = trim((string) ($body['username'] ?? ''));

if ($username === '') {
    api_json(['ok' => false, 'message' => 'El nombre de usuario es obligatorio.'], 422);
}

// 1. Verificar si el usuario existe
$stmt = $conn->prepare('SELECT id FROM usuarios WHERE username = ? LIMIT 1');
$stmt->bind_param('s', $username);
$stmt->execute();
$userRow = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$userRow) {
    // Para seguridad, usamos el mismo mensaje para evitar enumeración de usuarios
    api_json(['ok' => true, 'message' => 'Solicitud recibida. Si el usuario existe, se notificará al administrador.']);
}

$userId = (int) $userRow['id'];

// 2. Verificar si ya existe una solicitud PENDIENTE
$checkStmt = $conn->prepare("SELECT id FROM solicitudes_restablecimiento WHERE usuario_id = ? AND estado = 'PENDIENTE' LIMIT 1");
$checkStmt->bind_param('i', $userId);
$checkStmt->execute();
$existRequest = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

if ($existRequest) {
    api_json(['ok' => true, 'message' => 'Ya existe una solicitud pendiente de restablecimiento para este usuario.']);
}

// 3. Crear la nueva solicitud
$insertStmt = $conn->prepare("INSERT INTO solicitudes_restablecimiento (usuario_id, estado) VALUES (?, 'PENDIENTE')");
$insertStmt->bind_param('i', $userId);

if ($insertStmt->execute()) {
    $insertStmt->close();
    api_json(['ok' => true, 'message' => 'Solicitud enviada correctamente. Comunícate con tu administrador para que la apruebe.']);
} else {
    $insertStmt->close();
    api_json(['ok' => false, 'message' => 'Error al registrar la solicitud.'], 500);
}
