<?php
session_start();
require_once 'conexion.php';
if (!isset($_SESSION['user_id']) || $_SESSION['username'] !== 'sistemas') {
    header("Location: login.php"); exit();
}
$query = "
    SELECT f.id, f.created_at, u.username, a.nombre_area, f.aseo_rutinario, f.estado
    FROM formulario_parte1 f
    JOIN usuarios u ON f.responsable = u.id
    JOIN areas a ON f.area_id = a.id
    ORDER BY f.created_at DESC
    LIMIT 100
";
$result = $conn->query($query);
$conn->close();
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Formularios</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
    <div class="sidebar" id="sidebar">
        <div class="logo">
            <img src="images/logo.webp" alt="Logo" width="60">
            <span class="logo-text">Admin Dashboard</span>
        </div>
        <ul class="nav-menu">
            <li><a href="admindash.php" class="nav-link"><i class="fas fa-home"></i><span>Inicio Admin</span></a></li>
            <li><a href="usuarios.php" class="nav-link"><i class="fas fa-users"></i><span>Usuarios</span></a></li>
            <li><a href="crear_usuario.php" class="nav-link"><i class="fas fa-user-plus"></i><span>Crear Usuario</span></a></li>
            <li><a href="areas.php" class="nav-link"><i class="fas fa-hospital"></i><span>Áreas</span></a></li>
            <li><a href="formularios.php" class="nav-link active"><i class="fas fa-clipboard"></i><span>Formularios</span></a></li>
            <li><a href="reset_clave.php" class="nav-link"><i class="fa-solid fa-lock"></i><span>Resetear Clave</span></a></li>
            <li><a href="logout.php" class="nav-link"><i class="fas fa-sign-out-alt"></i><span>Cerrar Sesión</span></a></li>
        </ul>
    </div>
    <button class="toggle-sidebar"><i class="fas fa-bars"></i></button>
    <div class="overlay" id="overlay"></div>
    <div class="main-content">
        <h2>Todos los Formularios</h2>
        <div class="tabla-container">
            <table>
                <thead>
                    <tr>
                        <th>Fecha y Hora</th>
                        <th>Usuario</th>
                        <th>Área</th>
                        <th>Turno</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    <?php while($row = $result->fetch_assoc()): ?>
                    <tr>
                        <td><?= (new DateTime($row['created_at']))->format('Y-m-d h:i:s A') ?></td>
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
                            <a href="editar_formulario.php?id=<?= (int)$row['id'] ?>" class="btn-review">Revisar</a>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
        </div>
    </div>
<script>
const toggleBtn = document.querySelector('.toggle-sidebar');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed'); overlay.classList.toggle('active');
});
overlay.addEventListener('click', () => {
    sidebar.classList.add('collapsed'); overlay.classList.remove('active');
});
</script>
</body>
</html>
