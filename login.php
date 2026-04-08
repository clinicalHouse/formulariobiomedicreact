<?php
session_start();
require_once 'conexion.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username']);
    $password = trim($_POST['password']);

    // Consulta usuario en la BD
    $sql = "SELECT id, rol, password, area FROM usuarios WHERE username = ? LIMIT 1";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 1) {
        $user = $result->fetch_assoc();

        if (password_verify($password, $user['password'])) {
            $_SESSION['user_id']    = $user['id'];
            $_SESSION['username']   = $username;
            $_SESSION['user_role']  = $user['rol'];
            $_SESSION['user_area']  = !empty($user['area']) ? $user['area'] : null;

            // Redirección según tipo de usuario y rol
            if ($username === 'sistemas') {
                header("Location: admindash.php");
            } elseif ($user['rol'] === 'supervisor') {
                header("Location: dashboard.php");
            } else {
                header("Location: formulario_parte1.php");
            }
            exit;
        } else {
            $error = "Error: Credenciales inválidas.";
        }
    } else {
        $error = "Error: Usuario no encontrado.";
    }
}
?>

<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Iniciar Sesión</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap"
        rel="stylesheet">
    <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">

    <link rel="stylesheet" href="css/login.css">
    <style>
    span.toggle-password {
        cursor: pointer;
        position: absolute;
    }

    .password-wrapper {
        position: relative;
        display: flex;
        align-items: center;
    }
    .buttonSubmit {
        margin-top: 15px;
    }
    @media (min-width: 460px) {
        img {
            position: relative;
            width: 100%;
        }
    }
    </style>
</head>

<body>

    <div class="app">
        <div class="poster-content">
            <div class="poster-header">
                <img src="images/logoCH.webp" alt="">
            </div>
            <div class="poster-cuerpo">
                <img src="images/fondoMedico.webp" alt="">
            </div>
        </div>

        <div class="login-container">
            <form method="post" action="login.php" class="login-form">
                <img src="images/logofinal.png" alt="Logo de la empresa">
                <h1>Iniciar Sesión</h1>

                <?php if ($error): ?>
                <div class="error-message"><?php echo htmlspecialchars($error); ?></div>
                <?php endif; ?>

                <label for="username">Usuario:</label>
                <input type="text" name="username" id="username" required>

                <label for="password">Contraseña:</label>
                <div class="password-wrapper">
                    <input type="password" name="password" id="password" required>
                    <span class="toggle-password" onclick="togglePasswordVisibility()">👁️</span>
                </div>

                <button type="submit" class="buttonSubmit">Ingresar</button>
            </form>
        </div>
    </div>

    <script>
    function togglePasswordVisibility() {
        const passwordInput = document.getElementById('password');
        const toggleIcon = document.querySelector('.toggle-password');

        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.textContent = '🙈';
        } else {
            passwordInput.type = 'password';
            toggleIcon.textContent = '👁️';
        }
    }
    </script>

</body>
</html>
