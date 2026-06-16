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

        // Fetch associated areas
        $areasStmt = $conn->prepare('
            SELECT a.id, a.nombre_area 
            FROM areas a
            JOIN sede_areas sa ON a.id = sa.area_id
            WHERE sa.sede_id = ?
            ORDER BY a.nombre_area ASC
        ');
        $areasStmt->bind_param('i', $id);
        $areasStmt->execute();
        $areasResult = $areasStmt->get_result();
        $areas = [];
        while ($areaRow = $areasResult->fetch_assoc()) {
            $areas[] = [
                'id' => (int) $areaRow['id'],
                'nombre_area' => $areaRow['nombre_area'],
            ];
        }
        $areasStmt->close();

        api_json([
            'ok' => true,
            'data' => [
                'id' => (int) $row['id'],
                'nombre_sede' => $row['nombre_sede'],
                'areas' => $areas,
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
    $areaIds = $body['area_ids'] ?? [];

    if ($nombre === '') {
        api_json(['ok' => false, 'message' => 'El nombre de la sede es obligatorio.'], 422);
    }

    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare('INSERT INTO sedes (nombre_sede) VALUES (?)');
        $stmt->bind_param('s', $nombre);
        $stmt->execute();
        $newSedeId = $stmt->insert_id;
        $stmt->close();

        if (is_array($areaIds) && count($areaIds) > 0) {
            $insStmt = $conn->prepare('INSERT INTO sede_areas (sede_id, area_id) VALUES (?, ?)');
            foreach ($areaIds as $areaId) {
                $aId = (int) $areaId;
                $insStmt->bind_param('ii', $newSedeId, $aId);
                $insStmt->execute();
            }
            $insStmt->close();
        }

        $conn->commit();
        api_json(['ok' => true, 'message' => 'Sede creada correctamente.', 'data' => ['id' => $newSedeId]], 201);
    } catch (Throwable $t) {
        $conn->rollback();
        api_json(['ok' => false, 'message' => 'Error al crear la sede: ' . $t->getMessage()], 500);
    }
}

if ($method === 'PUT') {
    $body = api_request_body();
    $id = (int) ($body['id'] ?? 0);
    $nombre = trim((string) ($body['nombre_sede'] ?? ''));
    $areaIds = $body['area_ids'] ?? null;

    if ($id <= 0 || $nombre === '') {
        api_json(['ok' => false, 'message' => 'Datos invalidos.'], 422);
    }

    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare('UPDATE sedes SET nombre_sede = ? WHERE id = ?');
        $stmt->bind_param('si', $nombre, $id);
        $stmt->execute();
        $stmt->close();

        if (is_array($areaIds)) {
            $delStmt = $conn->prepare('DELETE FROM sede_areas WHERE sede_id = ?');
            $delStmt->bind_param('i', $id);
            $delStmt->execute();
            $delStmt->close();

            if (count($areaIds) > 0) {
                $insStmt = $conn->prepare('INSERT INTO sede_areas (sede_id, area_id) VALUES (?, ?)');
                foreach ($areaIds as $areaId) {
                    $aId = (int) $areaId;
                    $insStmt->bind_param('ii', $id, $aId);
                    $insStmt->execute();
                }
                $insStmt->close();
            }
        }

        $conn->commit();
        api_json(['ok' => true, 'message' => 'Sede actualizada correctamente.']);
    } catch (Throwable $t) {
        $conn->rollback();
        api_json(['ok' => false, 'message' => 'Error al actualizar la sede: ' . $t->getMessage()], 500);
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
