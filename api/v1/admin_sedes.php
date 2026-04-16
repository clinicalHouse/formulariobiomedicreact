<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();
// Solo el rol sistemas puede gestionar sedes maestras
api_require_exclusive_sistemas();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id > 0) {
        $stmt = $conn->prepare('SELECT id, nombre_sede FROM sedes WHERE id = ? LIMIT 1');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$row) {
            api_json(['ok' => false, 'message' => 'Sede no encontrada.'], 404);
        }

        api_json([
            'ok' => true,
            'data' => [
                'id' => (int) $row['id'],
                'nombre_sede' => $row['nombre_sede'],
            ],
        ]);
    }

    $result = $conn->query('SELECT id, nombre_sede FROM sedes ORDER BY id ASC');
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = [
            'id' => (int) $row['id'],
            'nombre_sede' => $row['nombre_sede'],
        ];
    }
    api_json(['ok' => true, 'data' => ['items' => $rows, 'total' => count($rows)]]);
}

if ($method === 'POST') {
    $body = api_request_body();
    $nombre = trim((string) ($body['nombre_sede'] ?? ''));

    if ($nombre === '') {
        api_json(['ok' => false, 'message' => 'El nombre de la sede es obligatorio.'], 422);
    }

    $stmt = $conn->prepare('INSERT INTO sedes (nombre_sede) VALUES (?)');
    $stmt->bind_param('s', $nombre);

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Sede creada correctamente.', 'data' => ['id' => $stmt->insert_id]], 201);
    } else {
        api_json(['ok' => false, 'message' => 'Error al crear la sede.'], 500);
    }
}

if ($method === 'PUT') {
    $body = api_request_body();
    $id = (int) ($body['id'] ?? 0);
    $nombre = trim((string) ($body['nombre_sede'] ?? ''));

    if ($id <= 0 || $nombre === '') {
        api_json(['ok' => false, 'message' => 'Datos invalidos.'], 422);
    }

    $stmt = $conn->prepare('UPDATE sedes SET nombre_sede = ? WHERE id = ?');
    $stmt->bind_param('si', $nombre, $id);

    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Sede actualizada correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al actualizar la sede.'], 500);
    }
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);

    if ($id <= 0) {
        api_json(['ok' => false, 'message' => 'ID invalido.'], 422);
    }

    // Verificar si hay registros dependientes (opcional, pero buena practica)
    $stmt = $conn->prepare('SELECT id FROM formulario_parte1 WHERE sede_id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    if ($stmt->get_result()->fetch_assoc()) {
        api_json(['ok' => false, 'message' => 'No puedes eliminar esta sede porque tiene registros asociados.'], 409);
    }
    $stmt->close();

    $stmt = $conn->prepare('DELETE FROM sedes WHERE id = ?');
    $stmt->bind_param('i', $id);
    if ($stmt->execute()) {
        api_json(['ok' => true, 'message' => 'Sede eliminada correctamente.']);
    } else {
        api_json(['ok' => false, 'message' => 'Error al eliminar la sede.'], 500);
    }
}

api_json(['ok' => false, 'message' => 'Metodo no permitido.'], 405);
