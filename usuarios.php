<?php
session_start();
if (!isset($_SESSION['user_id']) || $_SESSION['username'] !== 'sistemas') {
    header("Location: login.php");
    exit();
}
require_once 'conexion.php';
$usuarios = $conn->query("SELECT id, username, rol, area FROM usuarios")->fetch_all(MYSQLI_ASSOC);
$conn->close();
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Usuarios</title>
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
            <li class="nav-item"><a href="admindash.php" class="nav-link"><i class="fas fa-home"></i><span>Inicio Admin</span></a></li>
            <li class="nav-item"><a href="usuarios.php" class="nav-link active"><i class="fas fa-users"></i><span>Usuarios</span></a></li>
            <li class="nav-item"><a href="crear_usuario.php" class="nav-link"><i class="fas fa-user-plus"></i><span>Crear Usuario</span></a></li>
            <li class="nav-item"><a href="areas.php" class="nav-link"><i class="fas fa-hospital"></i><span>Áreas</span></a></li>
            <li class="nav-item"><a href="formularios.php" class="nav-link"><i class="fas fa-clipboard"></i><span>Formularios</span></a></li>
            <li class="nav-item"><a href="reset_clave.php" class="nav-link"><i class="fa-solid fa-lock"></i><span>Resetear Clave</span></a></li>
            <li class="nav-item"><a href="logout.php" class="nav-link"><i class="fas fa-sign-out-alt"></i><span>Cerrar Sesión</span></a></li>
        </ul>
    </div>
    <button class="toggle-sidebar"><i class="fas fa-bars"></i></button>
    <div class="overlay" id="overlay"></div>
    <div class="main-content">
        <h2>Gestión de Usuarios</h2>
        <div class="tabla-container">
            <table>
                <tr><th>ID</th><th>Usuario</th><th>Rol</th><th>Áreas</th><th>Acciones</th></tr>
                <?php foreach ($usuarios as $user): ?>
                <tr>
                    <td><?= $user['id'] ?></td>
                    <td><?= htmlspecialchars($user['username']) ?></td>
                    <td><?= htmlspecialchars($user['rol']) ?></td>
                    <td><?= htmlspecialchars($user['area']) ?></td>
                    <td>
                        <a href="editar_usuario.php?id=<?= $user['id'] ?>" class="btn-review">Editar</a>
                        <a href="reset_clave.php?id=<?= $user['id'] ?>" class="btn-review">Reset Clave</a>
                    </td>
                </tr>
                <?php endforeach; ?>
            </table>
        </div>
    </div>
<script>
const toggleBtn = document.querySelector('.toggle-sidebar');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    overlay.classList.toggle('active');
});
overlay.addEventListener('click', () => {
    sidebar.classList.add('collapsed');
    overlay.classList.remove('active');
});
</script>
</body>
</html>
