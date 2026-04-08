<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

if (!isset($_SESSION['user_id']) || $_SESSION['username'] !== 'sistemas') {
    header("Location: login.php");
    exit();
}

$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

$conn = new mysqli($servername, $username, $password, $dbname);
if ($conn->connect_error) {
    die("Error en la conexión: " . $conn->connect_error);
}

// --- Contadores globales ---
$qpend = $conn->query("SELECT COUNT(*) AS total FROM formulario_parte1 WHERE estado = 'PENDIENTE'");
$total_pendientes = $qpend->fetch_assoc()['total'];
$qrev = $conn->query("SELECT COUNT(*) AS total FROM formulario_parte1 WHERE estado = 'COMPLETADO'");
$total_completados = $qrev->fetch_assoc()['total'];
$conn->close();
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Admin Dashboard</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="css/styles.css">
<style>
body { margin:0; font-family:'Segoe UI',sans-serif; background:#f4f6f9;}
.sidebar {
    width:250px; background:linear-gradient(180deg,#2c2a9b,#5764c7);
    color:#fff; height:100vh; padding:20px 0; position:fixed; left:0; top:0;
    transition:all 0.3s ease; z-index:1000;
}
.sidebar.collapsed { width:70px; }
.sidebar .logo { text-align:center; margin-bottom:30px; transition:opacity .3s ease; }
.sidebar.collapsed .logo-text { display:none; }
.nav-menu { list-style:none; padding:0; margin:0; }
.nav-item { margin:15px 0; }
.nav-link { display:flex; align-items:center; padding:10px 20px; color:#fff; text-decoration:none; transition:all 0.3s; }
.nav-link i { margin-right:10px; font-size:18px; }
.sidebar.collapsed .nav-link span { display:none; }
.sidebar.collapsed .nav-link { justify-content:center; }
.nav-link:hover { background:rgba(255,255,255,0.1); border-radius:8px; }
.toggle-sidebar {
    position:fixed; top:15px; left:150px;
    font-size:22px; background:#2c2a9b; color:white;
    border:none; padding:10px 15px; border-radius:6px;
    cursor:pointer; z-index:1100; transition:left 0.3s ease;
}
.sidebar.collapsed ~ .toggle-sidebar { left:40px; }
.overlay {
    position:fixed; top:0; left:0; width:100%; height:100%;
    background:rgba(0,0,0,0.5); z-index:900; display:none;
}
.overlay.active { display:block; }
.main-content { margin-left:250px; padding:30px; flex:1; transition:margin-left 0.3s ease;}
.sidebar.collapsed ~ .main-content { margin-left:70px; }
.cards { display:flex; gap:20px; justify-content:center; margin-bottom:20px; }
.card { flex:1; padding:25px; border-radius:12px; text-align:center; font-size:1.3em; font-weight:bold;
        color:#333; box-shadow:0 6px 20px rgba(0,0,0,0.08); cursor:pointer;}
.card-pendientes { background:linear-gradient(135deg,#f6d365 0%,#fda085 100%);}
.card-revisados {background:linear-gradient(135deg,#96fbc4 0%,#f9f586 100%);}
@media (max-width: 700px) {
    .main-content {margin-left:0;padding:10px;}
    .sidebar {width:100vw;height:auto;position:relative;}
}
</style>
</head>
<body>
    <div class="sidebar" id="sidebar">
        <div class="logo">
            <img src="images/logo.webp" alt="Logo" width="60">
            <span class="logo-text">Admin Dashboard</span>
        </div>
        <ul class="nav-menu">
            <li class="nav-item"><a href="admindash.php" class="nav-link"><i class="fas fa-home"></i><span>Inicio Admin</span></a></li>
            <li class="nav-item"><a href="usuarios.php" class="nav-link"><i class="fas fa-users"></i><span>Usuarios</span></a></li>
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
        <h2>Admin Dashboard</h2>
        <p>Hola, <?= htmlspecialchars($_SESSION['username'] ?? '') ?> (Administrador)</p>
        <div class="cards">
            <div class="card card-pendientes">Pendientes<br><?= $total_pendientes ?></div>
            <div class="card card-revisados">Completados<br><?= $total_completados ?></div>
        </div>
        <p>Utiliza la barra lateral para gestionar usuarios, áreas, formularios y más funciones administrativas.</p>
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
