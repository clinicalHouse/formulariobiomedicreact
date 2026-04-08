<?php
include 'conexion.php';

// --- CONFIGURACIÓN DE PAGINACIÓN ---
$registros_por_pagina = 20;
$pagina_actual = filter_input(INPUT_GET, 'pagina', FILTER_VALIDATE_INT) ?: 1;
$offset = ($pagina_actual - 1) * $registros_por_pagina;

// --- GESTIÓN DE ORDENAMIENTO ---
$columnas_permitidas = ['fecha', 'created_at'];
$orden_columna = in_array($_GET['orden_columna'] ?? '', $columnas_permitidas) ? $_GET['orden_columna'] : 'fecha';
$orden_direccion = ($_GET['orden_direccion'] ?? '') === 'ASC' ? 'ASC' : 'DESC';
$nueva_direccion = ($orden_direccion === 'ASC') ? 'DESC' : 'ASC';

// --- LÓGICA DE BÚSQUEDA ---
$realizar_busqueda = !empty($_GET['fecha']) || !empty($_GET['turno']) || !empty($_GET['area']) || !empty($_GET['responsable']);
$resultados = [];
$total_registros = 0;

if ($realizar_busqueda) {
    $query_base = "FROM formulario_parte1 AS f
                   JOIN areas AS a ON f.area_id = a.id
                   JOIN usuarios AS u ON f.responsable = u.id
                   WHERE 1=1";
    
    $params = [];
    $types = '';

    if (!empty($_GET['fecha'])) { 
        $query_base .= " AND f.fecha = ?"; 
        $params[] = $_GET['fecha']; 
        $types .= 's'; 
    }
    if (!empty($_GET['turno'])) { 
        $query_base .= " AND f.aseo_rutinario = ?"; 
        $params[] = $_GET['turno']; 
        $types .= 's'; 
    }
    if (!empty($_GET['area'])) { 
        $query_base .= " AND a.id = ?"; 
        $params[] = (int)$_GET['area']; 
        $types .= 'i'; 
    }
    if (!empty($_GET['responsable'])) { 
        $query_base .= " AND u.username LIKE ?"; 
        $params[] = '%' . $_GET['responsable'] . '%'; 
        $types .= 's'; 
    }

    // Total de registros
    $query_total = "SELECT COUNT(*) as total " . $query_base;
    $stmt_total = $conn->prepare($query_total);
    if (!empty($params)) { $stmt_total->bind_param($types, ...$params); }
    $stmt_total->execute();
    $total_registros = $stmt_total->get_result()->fetch_assoc()['total'];
    $stmt_total->close();

    // Resultados
    $query_select = "SELECT f.fecha, f.aseo_rutinario AS turno, a.nombre_area, u.username, f.created_at ";
    $query_final = $query_select . $query_base . " ORDER BY $orden_columna $orden_direccion LIMIT ? OFFSET ?";
    
    $stmt_final = $conn->prepare($query_final);
    $params_bind = $params;
    $types_bind = $types . 'ii';
    $params_bind[] = $registros_por_pagina;
    $params_bind[] = $offset;
    
    $stmt_final->bind_param($types_bind, ...$params_bind);
    $stmt_final->execute();
    $result = $stmt_final->get_result();
    while ($row = $result->fetch_assoc()) { $resultados[] = $row; }
    $stmt_final->close();
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Informe de Actividades</title>
    <link href="styles.css" rel="stylesheet">
    <style>
       body {
    background: #2c2a9b;
    background: linear-gradient(90deg, rgba(44, 42, 155, 1) 0%, rgba(87, 100, 199, 1) 100%, rgba(237, 221, 83, 1) 100%);
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 40px 20px;
    font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
}

        .informe-container {
            width: 100%;
            max-width: 1100px;
            background: #fff;
            border-radius: 12px;
            padding: 30px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.15);
            animation: fadeIn 0.6s ease-in-out;
        }
        h2 {
            text-align: center;
            margin-bottom: 25px;
            font-size: 28px;
            color: #333;
        }
        form {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }
        form label {
            font-weight: 600;
            margin-bottom: 6px;
            display: block;
            color: #444;
        }
        form input, form select {
            padding: 10px;
            border: 1px solid #ccc;
            border-radius: 6px;
            transition: all 0.3s ease;
            width: 100%;
        }
        form input:focus, form select:focus {
            border-color: #764ba2;
            box-shadow: 0 0 5px rgba(118,75,162,0.3);
            outline: none;
        }
        .btn {
            display: inline-block;
            padding: 10px 20px;
            background: linear-gradient(135deg,#667eea,#764ba2);
            color: #fff;
            font-weight: 600;
            text-align: center;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.3s ease;
            text-decoration: none;
        }
        .btn:hover {
            transform: translateY(-2px);
            background: linear-gradient(135deg,#5a67d8,#6b46c1);
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            background: #fff;
            border-radius: 8px;
            overflow: hidden;
        }
        th, td {
            padding: 12px;
            border-bottom: 1px solid #eee;
            text-align: left;
        }
        th {
            background: #f0f0f0;
            color: #333;
        }
        tr:hover {
            background: #f9f9ff;
            transition: background 0.3s ease;
        }
        .paginacion {
            margin-top: 20px;
            text-align: center;
        }
        .paginacion a, .paginacion span {
            margin: 0 3px;
            padding: 8px 12px;
            border: 1px solid #ddd;
            border-radius: 6px;
            text-decoration: none;
            color: #764ba2;
            font-weight: 600;
            transition: all 0.3s ease;
        }
        .paginacion a:hover {
            background: #764ba2;
            color: #fff;
        }
        .paginacion .actual {
            background: #764ba2;
            color: #fff;
        }
        .error-message {
            margin-top: 20px;
            padding: 15px;
            background: #ffe0e0;
            color: #b10000;
            border-radius: 6px;
            text-align: center;
            font-weight: 600;
        }
        @keyframes fadeIn {
            from { opacity:0; transform: translateY(20px); }
            to { opacity:1; transform: translateY(0); }
        }
    </style>
</head>
<body>
<div class="informe-container">
    <h2>Informe de Actividades de Limpieza</h2>

    <form method="GET" action="informe.php">
        <input type="hidden" name="orden_columna" value="<?= htmlspecialchars($orden_columna) ?>">
        <input type="hidden" name="orden_direccion" value="<?= htmlspecialchars($orden_direccion) ?>">

        <div>
            <label for="fecha">Fecha</label>
            <input type="date" id="fecha" name="fecha" value="<?= htmlspecialchars($_GET['fecha'] ?? '') ?>">
        </div>

        <div>
            <label for="turno">Turno</label>
            <select id="turno" name="turno">
                <option value="">Cualquier turno</option>
                <option value="AM" <?= (($_GET['turno'] ?? '') === 'AM') ? 'selected' : '' ?>>AM</option>
                <option value="PM" <?= (($_GET['turno'] ?? '') === 'PM') ? 'selected' : '' ?>>PM</option>
            </select>
        </div>

        <div>
            <label for="area">Área</label>
            <select id="area" name="area">
                <option value="">Cualquier área</option>
                <?php
                $areas_query = "SELECT id, nombre_area FROM areas ORDER BY nombre_area ASC";
                $areas_result = $conn->query($areas_query);
                while ($row = $areas_result->fetch_assoc()) {
                    $selected = (($_GET['area'] ?? '') == $row['id']) ? 'selected' : '';
                    echo "<option value='" . (int)$row['id'] . "' $selected>" . htmlspecialchars($row['nombre_area']) . "</option>";
                }
                ?>
            </select>
        </div>

        <div>
            <label for="responsable">Responsable</label>
            <input type="text" id="responsable" name="responsable" placeholder="Buscar..." value="<?= htmlspecialchars($_GET['responsable'] ?? '') ?>">
        </div>

        <div style="grid-column: 1 / -1; text-align:center; margin-top:10px;">
            <button type="submit" class="btn">Buscar</button>
            <a href="informe.php" class="btn">Limpiar</a>
        </div>
    </form>

    <!-- Resultados -->
    <div id="resultados" class="<?= $realizar_busqueda ? '' : 'hidden' ?>">
        <?php if ($realizar_busqueda): ?>
            <?php if (!empty($resultados)): ?>
                <table>
                    <thead>
                        <tr>
                            <?php $params_orden = $_GET; unset($params_orden['orden_direccion']); ?>
                            <th>
                                <a href="informe.php?<?= http_build_query(array_merge($params_orden, ['orden_columna' => 'fecha', 'orden_direccion' => $nueva_direccion])) ?>">
                                    Fecha <?= ($orden_columna === 'fecha') ? ($orden_direccion === 'ASC' ? '⬆️' : '⬇️') : '' ?>
                                </a>
                            </th>
                            <th>Turno</th>
                            <th>Área</th>
                            <th>Responsable</th>
                            <th>
                                <a href="informe.php?<?= http_build_query(array_merge($params_orden, ['orden_columna' => 'created_at', 'orden_direccion' => $nueva_direccion])) ?>">
                                    Fecha de Realización <?= ($orden_columna === 'created_at') ? ($orden_direccion === 'ASC' ? '⬆️' : '⬇️') : '' ?>
                                </a>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($resultados as $row): ?>
                        <tr>
                            <td><?= htmlspecialchars($row['fecha']) ?></td>
                            <td><?= htmlspecialchars($row['turno']) ?></td>
                            <td><?= htmlspecialchars($row['nombre_area']) ?></td>
                            <td><?= htmlspecialchars($row['username']) ?></td>
                            <td><?= htmlspecialchars($row['created_at']) ?></td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
                <?php $total_paginas = ceil($total_registros / $registros_por_pagina); if ($total_paginas > 1): ?>
                <div class="paginacion">
                    <?php $params_paginacion = $_GET; for ($i = 1; $i <= $total_paginas; $i++): $params_paginacion['pagina'] = $i; ?>
                        <?php if ($i == $pagina_actual): ?>
                            <span class="actual"><?= $i ?></span>
                        <?php else: ?>
                            <a href="informe.php?<?= http_build_query($params_paginacion) ?>"><?= $i ?></a>
                        <?php endif; ?>
                    <?php endfor; ?>
                </div>
                <?php endif; ?>
            <?php else: ?>
                <div class="error-message">No se encontraron registros con los filtros aplicados.</div>
            <?php endif; ?>
        <?php else: ?>
            <div class="error-message">Por favor, utilice los filtros para buscar los informes.</div>
        <?php endif; ?>
    </div>
</div>
</body>
</html>
