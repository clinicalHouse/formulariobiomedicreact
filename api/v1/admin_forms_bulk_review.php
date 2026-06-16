<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_dashboard_user();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
}

// --- Solo LILIANA PERALTA puede usar este endpoint ---
$username = strtoupper(trim((string) ($user['username'] ?? '')));
if ($username !== 'LILIANA PERALTA') {
    api_json(['ok' => false, 'message' => 'No autorizada para aprobación masiva.'], 403);
}

$body = api_request_body();
$observaciones = trim((string) ($body['observaciones'] ?? ''));

if (mb_strlen($observaciones) < 5) {
    api_json(['ok' => false, 'message' => 'La observación debe tener al menos 5 caracteres.'], 422);
}

// --- Obtener la última firma de la supervisora ---
$userId = (int) ($user['sub'] ?? 0);
$firma_path = '';

if ($userId > 0) {
    $sigStmt = $conn->prepare('SELECT ruta_firma FROM firmas WHERE usuario_id = ? ORDER BY created_at DESC LIMIT 1');
    $sigStmt->bind_param('i', $userId);
    $sigStmt->execute();
    $sigResult = $sigStmt->get_result();
    $sigRow = $sigResult->fetch_assoc();
    if ($sigRow) {
        $firma_path = (string) $sigRow['ruta_firma'];
    }
    $sigStmt->close();
}

if ($firma_path === '') {
    api_json(['ok' => false, 'message' => 'No se encontró firma registrada. Suba una firma primero desde la revisión individual.'], 422);
}

// --- Obtener áreas asignadas de la supervisora ---
$areas = api_area_names($user);
if ($areas === []) {
    api_json(['ok' => false, 'message' => 'No tiene áreas asignadas.'], 422);
}

$sedes = api_sede_names($user);

// --- UPDATE masivo: solo PENDIENTE, dentro de sus áreas y sedes asignadas ---
$placeholders = implode(',', array_fill(0, count($areas), '?'));
$sql = "UPDATE formulario_parte1 f
    JOIN areas a ON f.area_id = a.id
    LEFT JOIN sedes s ON f.sede_id = s.id
    SET f.estado = 'COMPLETADO',
        f.supervisor_observaciones = ?,
        f.supervisor_firma = ?
    WHERE f.estado = 'PENDIENTE'
    AND a.nombre_area IN ($placeholders)";

$types = 'ss' . str_repeat('s', count($areas));
$params = [$observaciones, $firma_path, ...$areas];

if ($sedes !== []) {
    $sedePlaceholders = implode(',', array_fill(0, count($sedes), '?'));
    $sql .= " AND s.nombre_sede IN ($sedePlaceholders)";
    $types .= str_repeat('s', count($sedes));
    $params = array_merge($params, $sedes);
}

$stmt = $conn->prepare($sql);
api_bind_dynamic_params($stmt, $types, $params);

if ($stmt->execute()) {
    $affected = $stmt->affected_rows;
    $stmt->close();

    api_json([
        'ok' => true,
        'message' => "Se aprobaron $affected formularios correctamente.",
        'data' => [
            'affected' => $affected,
            'firma' => $firma_path,
        ],
    ]);
} else {
    $stmt->close();
    api_json(['ok' => false, 'message' => 'Error al actualizar los formularios.'], 500);
}
