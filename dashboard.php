<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$usuario_id = $_SESSION['user_id'];
$usuario_area = $_SESSION['user_area'] ?? '';
$username = $_SESSION['username'] ?? 'Invitado';

$servername = "localhost";
$username_db = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

$conn = new mysqli($servername, $username_db, $password, $dbname);
if ($conn->connect_error) {
    die("Error en la conexión: " . $conn->connect_error);
}

// --- Contadores ---
$stmt = $conn->prepare("SELECT COUNT(*) as total FROM formulario_parte1 f 
                        JOIN areas a ON f.area_id = a.id 
                        WHERE f.estado = 'PENDIENTE' AND a.nombre_area = ?");
$stmt->bind_param("s", $usuario_area);
$stmt->execute();
$total_pendientes = $stmt->get_result()->fetch_assoc()['total'] ?? 0;
$stmt->close();

$stmt = $conn->prepare("SELECT COUNT(*) as total FROM formulario_parte1 f 
                        JOIN areas a ON f.area_id = a.id 
                        WHERE f.estado = 'COMPLETADO' AND a.nombre_area = ?");
$stmt->bind_param("s", $usuario_area);
$stmt->execute();
$total_revisados = $stmt->get_result()->fetch_assoc()['total'] ?? 0;
$stmt->close();

// --- Paginación ---
$registros_por_pagina = 15;
$pagina_actual = filter_input(INPUT_GET, 'pagina', FILTER_VALIDATE_INT) ?: 1;
$offset = ($pagina_actual - 1) * $registros_por_pagina;

// --- Ordenamiento ---
$columnas_permitidas = ['created_at', 'username', 'nombre_area', 'aseo_rutinario', 'estado'];
$orden_columna = in_array($_GET['orden_columna'] ?? '', $columnas_permitidas) ? $_GET['orden_columna'] : 'created_at';
$orden_direccion = ($_GET['orden_direccion'] ?? '') === 'ASC' ? 'ASC' : 'DESC';
$nueva_direccion = ($orden_direccion === 'ASC') ? 'DESC' : 'ASC';

// --- Filtro dinámico por estado ---
$where_estado = '';
if (isset($_GET['estado']) && in_array($_GET['estado'], ['PENDIENTE', 'COMPLETADO'])) {
    $where_estado = " AND f.estado = '" . $conn->real_escape_string($_GET['estado']) . "'";
}

// --- Query principal ---
$query = "
    SELECT f.id, f.created_at, u.username, a.nombre_area, f.aseo_rutinario, f.estado
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    JOIN areas a ON f.area_id = a.id
    WHERE a.nombre_area = ? $where_estado
    ORDER BY $orden_columna $orden_direccion
    LIMIT ? OFFSET ?
";
$stmt = $conn->prepare($query);
$stmt->bind_param("sii", $usuario_area, $registros_por_pagina, $offset);
$stmt->execute();
$resultados = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

// Total registros
$stmt = $conn->prepare("SELECT COUNT(*) as total 
                        FROM formulario_parte1 f 
                        JOIN areas a ON f.area_id = a.id 
                        WHERE a.nombre_area = ? $where_estado");
$stmt->bind_param("s", $usuario_area);
$stmt->execute();
$total_registros = $stmt->get_result()->fetch_assoc()['total'];
$total_paginas = ceil($total_registros / $registros_por_pagina);
$stmt->close();

$conn->close();

// Iniciales para avatar
$iniciales = strtoupper(substr($username, 0, 1));
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dashboard del Supervisor</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
    <div class="sidebar" id="sidebar">
        <div class="logo">
            <img src="images/logo.webp" alt="Logo" width="60">
            <div class="logo-text">Dashboard</div>
        </div>
        <ul class="nav-menu">
            <li class="nav-item">
                <a href="dashboard.php" class="nav-link" data-tooltip="Inicio">
                    <i class="fas fa-home"></i><span>Inicio</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="#" class="nav-link" data-tooltip="Formularios">
                    <i class="fas fa-clipboard"></i><span>Formularios</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="registro.php" class="nav-link" data-tooltip="Crear Usuario">
                    <i class="fas fa-user-plus"></i><span>Crear Usuario</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="reset_clave.php" class="nav-link" data-tooltip="Resetear Clave">
                    <i class="fa-solid fa-lock"></i><span>Resetear Clave</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="logout.php" class="nav-link" data-tooltip="Cerrar Sesión">
                    <i class="fas fa-sign-out-alt"></i><span>Cerrar Sesión</span>
                </a>
            </li>
        </ul>
    </div>

    <button class="toggle-sidebar" id="toggleBtn">
        <i class="fas fa-bars"></i>
    </button>

    <div class="main-content">
        <!-- Header superior -->
        <div class="top-header">
            <div class="header-left">
                <h1>Dashboard del Supervisor</h1>
                <div class="breadcrumb">
                    <a href="dashboard.php">Inicio</a> / Dashboard / <span><?= htmlspecialchars($usuario_area) ?></span>
                </div>
            </div>
            <div class="header-right">
                <button class="btn-refresh" onclick="location.reload()" title="Refrescar">
                    <i class="fas fa-sync-alt"></i>
                </button>
                <div class="user-avatar" title="<?= htmlspecialchars($username) ?>">
                    <?= $iniciales ?>
                </div>
            </div>
        </div>

        <!-- Cards de métricas -->
        <div class="cards">
            <div class="card card-pendientes" onclick="window.location.href='dashboard.php?estado=PENDIENTE'">
                <div class="card-icon">
                    <i class="fas fa-clock"></i>
                </div>
                <div class="card-content">
                    <div class="card-label">Pendientes</div>
                    <div class="card-value"><?= $total_pendientes ?></div>
                </div>
            </div>
            <div class="card card-revisados" onclick="window.location.href='dashboard.php?estado=COMPLETADO'">
                <div class="card-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="card-content">
                    <div class="card-label">Revisados</div>
                    <div class="card-value"><?= $total_revisados ?></div>
                </div>
            </div>
        </div>

        <!-- Tabla de revisiones -->
        <div class="tabla-container">
            <div class="tabla-header">
                <h3><i class="fas fa-list-ul"></i> Revisiones de Formularios</h3>
                <div class="tabla-filters">
                    <div class="filter-group">
                        <label>Estado</label>
                        <select onchange="window.location.href='dashboard.php?estado=' + this.value">
                            <option value="">Todos</option>
                            <option value="PENDIENTE" <?= (isset($_GET['estado']) && $_GET['estado'] === 'PENDIENTE') ? 'selected' : '' ?>>Pendientes</option>
                            <option value="COMPLETADO" <?= (isset($_GET['estado']) && $_GET['estado'] === 'COMPLETADO') ? 'selected' : '' ?>>Completados</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>
                                <a href="?orden_columna=created_at&orden_direccion=<?= $nueva_direccion ?><?= isset($_GET['estado']) ? '&estado='.$_GET['estado'] : '' ?>">
                                    Fecha y Hora <i class="fas fa-sort"></i>
                                </a>
                            </th>
                            <th>Responsable</th>
                            <th>Área</th>
                            <th>Turno</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php if (!empty($resultados)): ?>
                            <?php foreach ($resultados as $row): ?>
                            <tr>
                                <td><?php
                                    $date = new DateTime($row['created_at']);
                                    echo $date->format('Y-m-d h:i A');
                                ?></td>
                                <td><?= htmlspecialchars($row['username']) ?></td>
                                <td><?= htmlspecialchars($row['nombre_area']) ?></td>
                                <td><?= htmlspecialchars($row['aseo_rutinario']) ?></td>
                                <td>
                                    <?php if ($row['estado'] === 'PENDIENTE'): ?>
                                        <span class="estado-pendiente">Pendiente</span>
                                    <?php else: ?>
                                        <span class="estado-completado">Completado</span>
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <button class="btn-review" onclick="window.location.href='editar_formulario.php?id=<?= (int)$row['id'] ?>'">
                                        <i class="fas fa-eye"></i> Revisar
                                    </button>
                                </td>
                            </tr>
                            <?php endforeach; ?>
                        <?php else: ?>
                            <tr><td colspan="6" class="empty-table">No hay registros para mostrar.</td></tr>
                        <?php endif; ?>
                    </tbody>
                </table>
            </div>

            <!-- Paginación -->
            <?php if ($total_paginas > 1): ?>
            <div class="paginacion">
                <?php if ($pagina_actual > 1): ?>
                    <a href="?pagina=<?= $pagina_actual - 1 ?>&orden_columna=<?= $orden_columna ?>&orden_direccion=<?= $orden_direccion ?><?= isset($_GET['estado']) ? '&estado='.$_GET['estado'] : '' ?>">
                        <i class="fas fa-chevron-left"></i> Anterior
                    </a>
                <?php endif; ?>

                <?php for ($i = max(1, $pagina_actual - 2); $i <= min($total_paginas, $pagina_actual + 2); $i++): ?>
                    <?php if ($i == $pagina_actual): ?>
                        <span class="actual"><?= $i ?></span>
                    <?php else: ?>
                        <a href="?pagina=<?= $i ?>&orden_columna=<?= $orden_columna ?>&orden_direccion=<?= $orden_direccion ?><?= isset($_GET['estado']) ? '&estado='.$_GET['estado'] : '' ?>"><?= $i ?></a>
                    <?php endif; ?>
                <?php endfor; ?>

                <?php if ($pagina_actual < $total_paginas): ?>
                    <a href="?pagina=<?= $pagina_actual + 1 ?>&orden_columna=<?= $orden_columna ?>&orden_direccion=<?= $orden_direccion ?><?= isset($_GET['estado']) ? '&estado='.$_GET['estado'] : '' ?>">
                        Siguiente <i class="fas fa-chevron-right"></i>
                    </a>
                <?php endif; ?>
            </div>
            <?php endif; ?>
        </div>
    </div>

<script>
const toggleBtn = document.getElementById('toggleBtn');
const sidebar = document.getElementById('sidebar');

// Detectar si es móvil
function isMobile() {
    return window.innerWidth <= 768;
}

// Función para manejar el toggle
toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    
    if (isMobile()) {
        // En móviles: mostrar/ocultar con clase 'visible'
        sidebar.classList.toggle('visible');
    } else {
        // En desktop: colapsar con clase 'collapsed'
        sidebar.classList.toggle('collapsed');
    }
});

// Cerrar sidebar en móvil al hacer clic fuera
document.addEventListener('click', (e) => {
    if (isMobile() && sidebar.classList.contains('visible')) {
        if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
            sidebar.classList.remove('visible');
        }
    }
});

// Ajustar al redimensionar ventana
window.addEventListener('resize', () => {
    if (!isMobile()) {
        sidebar.classList.remove('visible');
    } else {
        sidebar.classList.remove('collapsed');
    }
});
</script>

</body>
</html>
