<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

$id = (int) ($_POST['id'] ?? 0);
$estado = trim((string) ($_POST['estado'] ?? ''));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));
$firma_path = trim((string) ($_POST['firma_existente'] ?? ''));

if ($id <= 0) {
    api_json(['ok' => false, 'message' => 'ID invalido.'], 422);
}

if (!in_array($estado, ['PENDIENTE', 'COMPLETADO'], true)) {
    api_json(['ok' => false, 'message' => 'Estado invalido.'], 422);
}

// Handle file upload if present
if (isset($_FILES['firma_archivo']) && $_FILES['firma_archivo']['error'] === UPLOAD_ERR_OK) {
    // --- VALIDACIÓN DE SEGURIDAD ---
    $allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    $max_size = 2 * 1024 * 1024; // 2MB

    $file_ext = strtolower(pathinfo($_FILES['firma_archivo']['name'], PATHINFO_EXTENSION));
    if (!in_array($file_ext, $allowed_extensions, true)) {
        api_json(['ok' => false, 'message' => 'Tipo de archivo no permitido. Solo se aceptan imágenes (jpg, png, gif, webp).'], 422);
    }
    if ($_FILES['firma_archivo']['size'] > $max_size) {
        api_json(['ok' => false, 'message' => 'Archivo demasiado grande. El tamaño máximo es 2MB.'], 422);
    }
    // --- FIN VALIDACIÓN ---

    $target_dir = dirname(__DIR__, 2) . '/uploads/';
    if (!is_dir($target_dir)) {
        mkdir($target_dir, 0755, true);
    }

    $filename = uniqid('sig_', true) . '.' . $file_ext;
    $target_file = $target_dir . $filename;

    if (move_uploaded_file($_FILES['firma_archivo']['tmp_name'], $target_file)) {
        $firma_path = 'uploads/' . $filename;
        
        // Save new signature for the user
        $userId = (int) ($user['sub'] ?? 0);
        if ($userId > 0) {
            $stmt_sig = $conn->prepare('INSERT INTO firmas (usuario_id, ruta_firma) VALUES (?, ?)');
            $stmt_sig->bind_param('is', $userId, $firma_path);
            $stmt_sig->execute();
            $stmt_sig->close();
        }
    } else {
        api_json(['ok' => false, 'message' => 'Error al subir el archivo de firma.'], 500);
    }
}

$stmt = $conn->prepare('UPDATE formulario_parte1 SET estado = ?, supervisor_observaciones = ?, supervisor_firma = ? WHERE id = ?');
$stmt->bind_param('sssi', $estado, $observaciones, $firma_path, $id);

if ($stmt->execute()) {
    api_json([
        'ok' => true, 
        'message' => 'Formulario revisado correctamente.',
        'data' => [
            'firma' => $firma_path,
            'estado' => $estado
        ]
    ]);
} else {
    api_json(['ok' => false, 'message' => 'Error al actualizar el formulario.'], 500);
}
