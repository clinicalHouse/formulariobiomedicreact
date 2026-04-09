<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
$user = api_require_auth();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $body = api_request_body();
    date_default_timezone_set('America/Bogota');
    $today = date('Y-m-d');

    $fecha = trim((string) ($body['fecha'] ?? ''));
    $responsable = (int) ($body['responsable'] ?? 0);
    $sedeId = (int) ($body['sede_id'] ?? 0);
    $turno = trim((string) ($body['aseo_rutinario'] ?? 'AM'));
    $areas = is_array($body['areas'] ?? null) ? $body['areas'] : [];

    if ($fecha !== $today) {
        api_json(['ok' => false, 'message' => 'La fecha debe ser la del dia actual.'], 422);
    }

    if ($responsable <= 0) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar un responsable valido.'], 422);
    }

    if ($sedeId <= 0) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar una sede.'], 422);
    }

    if (!in_array($turno, ['AM', 'PM'], true)) {
        api_json(['ok' => false, 'message' => 'El turno no es valido.'], 422);
    }

    if ($areas === []) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar al menos un area.'], 422);
    }

    $estado = 'PENDIENTE';
    $timestamp = date('Y-m-d H:i:s');
    $stmt = $conn->prepare('INSERT INTO formulario_parte1 (fecha, responsable, aseo_rutinario, estado, area_id, created_at, sede_id) VALUES (?, ?, ?, ?, ?, ?, ?)');

    try {
        $conn->begin_transaction();
        foreach ($areas as $areaId) {
            $areaIdInt = (int) $areaId;
            $stmt->bind_param('sissisi', $fecha, $responsable, $turno, $estado, $areaIdInt, $timestamp, $sedeId);
            $stmt->execute();
        }
        $conn->commit();
    } catch (Throwable $exception) {
        $conn->rollback();
        error_log($exception->getMessage());
        api_json(['ok' => false, 'message' => 'No se pudo guardar el formulario.'], 500);
    } finally {
        $stmt->close();
    }

    api_json([
        'ok' => true,
        'message' => 'Formulario enviado correctamente.',
        'submitted_by' => [
            'username' => $user['username'],
            'rol' => $user['rol'],
        ],
    ], 201);
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
