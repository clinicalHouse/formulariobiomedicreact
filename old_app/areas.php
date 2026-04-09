<?php
session_start();
require_once 'conexion.php';
if (!isset($_SESSION['user_id']) || $_SESSION['username'] !== 'sistemas') {
    header("Location: login.php"); exit();
}

// Crear nueva área
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['nombre_area'])) {
    $nombre_area = trim($_POST['nombre_area']);
    if ($nombre_area) {
        $stmt = $conn->prepare("INSERT INTO areas (nombre_area) VALUES (?)");
        $stmt->bind_param("s", $nombre_area);
        $stmt->execute();
        $stmt->close();
        // Recarga la página para ver el cambio
        header("Location: areas.php"); exit();
    }
}

// Cargar todas las áreas (modo seguro para evitar errores)
$areas = [];
$res = $conn->query("SELECT id, nombre_area FROM areas");
if ($res) {
    while ($row = $res->fetch_assoc()) {
        $areas[] = $row;
    }
}
$conn->close();
?>

<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Áreas</title>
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
            <li><a href="areas.php" class="nav-link active"><i class="fas fa-hospital"></i><span>Áreas</span></a></li>
            <li><a href="formularios.php" class="nav-link"><i class="fas fa-clipboard"></i><span>Formularios</span></a></li>
            <li><a href="reset_clave.php" class="nav-link"><i class="fa-solid fa-lock"></i><span>Resetear Clave</span></a></li>
            <li><a href="logout.php" class="nav-link"><i class="fas fa-sign-out-alt"></i><span>Cerrar Sesión</span></a></li>
        </ul>
    </div>
    <button class="toggle-sidebar"><i class="fas fa-bars"></i></button>
    <div class="overlay" id="overlay"></div>
    <div class="main-content">
        <h2>Lista de Áreas</h2>
        <div class="tabla-container">
            <table>
                <tr><th>ID</th><th>Nombre Área</th></tr>
                <?php foreach ($areas as $row): ?>
                <tr>
                    <td><?= $row['id'] ?? '' ?></td>
                    <td><?= htmlspecialchars($row['nombre_area'] ?? '') ?></td>
                </tr>
                <?php endforeach; ?>
            </table>
        </div>

        <h3>Crear Nueva Área</h3>
        <form method="post" class="tabla-container">
            <label>Nombre Área:</label>
            <input type="text" name="nombre_area" required>
            <button type="submit">Crear Área</button>
        </form>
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
