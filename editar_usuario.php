<?php
session_start();
require_once 'conexion.php';
if (!isset($_SESSION['user_id']) || $_SESSION['username'] !== 'sistemas') {
    header("Location: login.php"); exit();
}

// Obtener el usuario a editar por GET
$user_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

// Cargar datos usuario
$stmtUser = $conn->prepare("SELECT username, rol, area FROM usuarios WHERE id=? LIMIT 1");
$stmtUser->bind_param("i", $user_id);
$stmtUser->execute();
$resultUser = $stmtUser->get_result();
$user = $resultUser->fetch_assoc();
$stmtUser->close();
if (!$user) { echo "Usuario no encontrado"; exit; }

// Cargar áreas
$areas = [];
$res = $conn->query("SELECT id, nombre_area FROM areas");
if ($res) { while ($row = $res->fetch_assoc()) { $areas[] = $row; } }

// Procesar actualización
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = $_POST['username'];
    $rol = $_POST['rol'];
    $area_ids = !empty($_POST['area']) ? $_POST['area'] : [];
    $area_names = [];
    foreach ($area_ids as $id) {
        foreach ($areas as $a) {
            if ($a['id']==$id) $area_names[] = $a['nombre_area'];
        }
    }
    $area_final = implode(', ', $area_names);
    // Actualizar usuario
    $stmt = $conn->prepare("UPDATE usuarios SET username=?, rol=?, area=? WHERE id=?");
    $stmt->bind_param("sssi", $username, $rol, $area_final, $user_id);
    $stmt->execute();
    $stmt->close();
    header("Location: usuarios.php"); exit();
}

// Áreas actuales del usuario
$user_areas = array_map('trim', explode(',', $user['area'] ?? ''));
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Editar Usuario</title>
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
            <li><a href="formularios.php" class="nav-link"><i class="fas fa-clipboard"></i><span>Formularios</span></a></li>
            <li><a href="reset_clave.php" class="nav-link"><i class="fa-solid fa-lock"></i><span>Resetear Clave</span></a></li>
            <li><a href="logout.php" class="nav-link"><i class="fas fa-sign-out-alt"></i><span>Cerrar Sesión</span></a></li>
        </ul>
    </div>
    <button class="toggle-sidebar"><i class="fas fa-bars"></i></button>
    <div class="overlay" id="overlay"></div>
    <div class="main-content">
        <h2>Editar Usuario</h2>
        <form method="post" class="tabla-container">
            <label>Usuario:</label>
            <input type="text" name="username" required value="<?= htmlspecialchars($user['username']) ?>"><br><br>
            <label>Rol:</label>
            <select name="rol" required>
                <option value="usuario" <?= $user['rol']=='usuario'?'selected':'' ?>>Usuario</option>
                <option value="supervisor" <?= $user['rol']=='supervisor'?'selected':'' ?>>Supervisor</option>
            </select><br><br>
            <label>Áreas (selecciona varias si aplica):</label>
            <select name="area[]" multiple required>
                <?php foreach ($areas as $a): ?>
                    <option value="<?= $a['id'] ?>" <?= in_array($a['nombre_area'],$user_areas)?'selected':'' ?>><?= $a['nombre_area'] ?></option>
                <?php endforeach; ?>
            </select>
            <br><br>
            <button type="submit">Guardar cambios</button>
            <a href="usuarios.php" class="btn-review">Volver</a>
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
