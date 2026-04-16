<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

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
        api_json(['ok' => false, 'message' => 'Solo se permite reportar la fecha actual (' . $today . ').'], 422);
    }

    if ($responsable <= 0) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar un responsable válido.'], 422);
    }

    // 1. Verificar Permisos de Área
    $stmtUser = $conn->prepare('SELECT area FROM usuarios WHERE id = ?');
    $stmtUser->bind_param('i', $responsable);
    $stmtUser->execute();
    $userData = $stmtUser->get_result()->fetch_assoc();
    $stmtUser->close();

    if (!$userData) {
        api_json(['ok' => false, 'message' => 'Usuario no encontrado.'], 404);
    }

    $allowedAreaNames = array_map('trim', explode(',', $userData['area'] ?? ''));
    
    // Convertir IDs solicitados a nombres para verificar contra la cadena del usuario
    $placeholders = implode(',', array_fill(0, count($areas), '?'));
    $stmtAreas = $conn->prepare("SELECT id, nombre_area FROM areas WHERE id IN ($placeholders)");
    $stmtAreas->bind_param(str_repeat('i', count($areas)), ...$areas);
    $stmtAreas->execute();
    $areasResult = $stmtAreas->get_result();
    
    $requestedAreasData = [];
    while ($row = $areasResult->fetch_assoc()) {
        $requestedAreasData[(int)$row['id']] = $row['nombre_area'];
    }
    $stmtAreas->close();

    foreach ($areas as $areaId) {
        $name = $requestedAreasData[(int)$areaId] ?? null;
        if (!$name || !in_array($name, $allowedAreaNames, true)) {
            api_json(['ok' => false, 'message' => "No tienes permiso para reportar en el área: " . ($name ?? $areaId)], 403);
        }
    }

    if ($sedeId <= 0) {
        api_json(['ok' => false, 'message' => 'Debes seleccionar una sede.'], 422);
    }

    if (!in_array($turno, ['AM', 'PM'], true)) {
        api_json(['ok' => false, 'message' => 'El turno no es válido.'], 422);
    }

    $estado = 'PENDIENTE';
    $timestamp = date('Y-m-d H:i:s');
    
    // 2. Preparar inserción y check de duplicados
    $stmtCheck = $conn->prepare('SELECT id FROM formulario_parte1 WHERE responsable = ? AND fecha = ? AND area_id = ? AND aseo_rutinario = ? LIMIT 1');
    $stmtInsert = $conn->prepare('INSERT INTO formulario_parte1 (fecha, responsable, aseo_rutinario, estado, area_id, created_at, sede_id) VALUES (?, ?, ?, ?, ?, ?, ?)');

    try {
        $conn->begin_transaction();
        foreach ($areas as $areaId) {
            $areaIdInt = (int) $areaId;
            
            // Check duplicado
            $stmtCheck->bind_param('isis', $responsable, $fecha, $areaIdInt, $turno);
            $stmtCheck->execute();
            if ($stmtCheck->get_result()->num_rows > 0) {
                throw new Exception("Ya existe un reporte para el área " . ($requestedAreasData[$areaIdInt] ?? $areaIdInt) . " en esta fecha y turno.");
            }

            // Insertar
            $stmtInsert->bind_param('sissisi', $fecha, $responsable, $turno, $estado, $areaIdInt, $timestamp, $sedeId);
            $stmtInsert->execute();
        }
        $conn->commit();
    } catch (Throwable $exception) {
        $conn->rollback();
        api_json(['ok' => false, 'message' => $exception->getMessage()], 422);
    } finally {
        $stmtCheck->close();
        $stmtInsert->close();
    }

    api_json([
        'ok' => true,
        'message' => 'Formulario enviado correctamente.',
    ], 201);
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
