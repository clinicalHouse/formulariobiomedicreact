<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
api_require_exclusive_sistemas();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$body = api_request_body();
$id = (int) ($body['id'] ?? 0);

if ($id <= 0) {
    api_json(['ok' => false, 'message' => 'ID de solicitud invalido.'], 400);
}

$stmt = $conn->prepare("UPDATE solicitudes_restablecimiento SET estado = 'RESUELTO' WHERE id = ?");
$stmt->bind_param('i', $id);

if ($stmt->execute()) {
    $stmt->close();
    api_json(['ok' => true, 'message' => 'Solicitud resuelta.']);
} else {
    $stmt->close();
    api_json(['ok' => false, 'message' => 'Error al resolver la solicitud.'], 500);
}
