<?php
// Conectar a la base de datos
require_once 'conexion.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Recoger los datos del formulario
    $username = $_POST['username'];
    $rol = $_POST['rol'];
    $password = isset($_POST['password']) ? $_POST['password'] : null; // Obtener contraseña si existe

    // Validar si ya existe el usuario
    $sql_check = "SELECT id FROM usuarios WHERE username = ?";
    $stmt_check = $conn->prepare($sql_check);
    $stmt_check->bind_param("s", $username);
    $stmt_check->execute();
    $stmt_check->store_result();

    if ($stmt_check->num_rows > 0) {
        echo "Error: El nombre de usuario ya existe.";
    } else {
        if ($rol === 'usuario') {
            // Validar y obtener las áreas seleccionadas para usuarios
            if (!empty($_POST['area'])) {
                $area_ids = $_POST['area']; // Obtener los IDs de las áreas seleccionadas

                // Consultar los nombres de las áreas usando los IDs seleccionados
                $area_names = [];
                foreach ($area_ids as $area_id) {
                    $area_query = "SELECT nombre_area FROM areas WHERE id = ?";
                    $stmt_area = $conn->prepare($area_query);
                    $stmt_area->bind_param("i", $area_id);
                    $stmt_area->execute();
                    $stmt_area->bind_result($nombre_area);
                    $stmt_area->fetch();
                    $area_names[] = $nombre_area; // Guardar el nombre del área
                    $stmt_area->close();
                }
                $nombre_areas = implode(', ', $area_names); // Concatenar nombres de áreas
                // Inserción de usuario con áreas
                $sql = "INSERT INTO usuarios (username, rol, area) VALUES (?, ?, ?)";
                $stmt = $conn->prepare($sql);
                $stmt->bind_param("sss", $username, $rol, $nombre_areas);
            } else {
                echo "Error: Debe seleccionar al menos un área para el rol de usuario.";
                exit;
            }
        } elseif ($rol === 'supervisor') {
            // Inserción de supervisor con contraseña encriptada
            if (!empty($password)) {
                $hashed_password = password_hash($password, PASSWORD_DEFAULT);
                $sql = "INSERT INTO usuarios (username, password, rol, area) VALUES (?, ?, ?, '')"; // Cambiado NULL a ''
                $stmt = $conn->prepare($sql);
                $stmt->bind_param("sss", $username, $hashed_password, $rol);
            } else {
                echo "Error: La contraseña es requerida para el rol de supervisor.";
                exit;
            }
        }

        // Ejecutar la consulta de inserción
        if ($stmt->execute()) {
            echo "Usuario creado exitosamente.";
            header("Location: success_page.php"); // Redirigir a una página de éxito
            exit; 
        } else {
            echo "Error al crear el usuario: " . $stmt->error;
        }

        $stmt->close();
    }

    $stmt_check->close();
    $conn->close();
}
?>

<!-- Formulario de creación de usuario -->
<form method="post" enctype="multipart/form-data">
    <label for="username">Nombre de usuario:</label>
    <input type="text" name="username" id="username" required><br><br>

    <label for="rol">Rol:</label>
    <select name="rol" id="rol" required>
        <option value="usuario">Usuario</option>
        <option value="supervisor">Supervisor</option>
    </select><br><br>

    <!-- Contenedor para selección de áreas, solo para usuarios -->
    <div id="area-container" style="display: none;"> 
        <label for="area">Áreas:</label>
        <select name="area[]" id="area" multiple required>
            <option value="">Seleccione al menos una área</option>
            <?php
            // Cargar las áreas desde la base de datos
            $areas_query = "SELECT id, nombre_area FROM areas";
            $areas_result = $conn->query($areas_query);

            if ($areas_result->num_rows > 0) {
                while($row = $areas_result->fetch_assoc()) {
                    echo "<option value='" . $row['id'] . "'>" . $row['nombre_area'] . "</option>";
                }
            }
            ?>
        </select>
        <br><br>
    </div>

    <!-- Contenedor de contraseña, solo para supervisores -->
    <div id="password-container" style="display: none;">
        <label for="password">Contraseña:</label>
        <input type="password" name="password" id="password" required><br><br>
    </div>

    <button type="submit">Crear Usuario</button>
</form>

<script>
    // Mostrar/ocultar campos según el rol seleccionado
    const rolSelect = document.getElementById('rol');
    const areaContainer = document.getElementById('area-container');
    const passwordContainer = document.getElementById('password-container');

    rolSelect.addEventListener('change', () => {
        if (rolSelect.value === 'usuario') {
            areaContainer.style.display = 'block';
            passwordContainer.style.display = 'none';
            document.getElementById('password').required = false;
        } else if (rolSelect.value === 'supervisor') {
            areaContainer.style.display = 'none';
            passwordContainer.style.display = 'block';
            document.getElementById('password').required = true;
        }
    });

    // Inicializar visibilidad de los campos al cargar la página
    rolSelect.dispatchEvent(new Event('change'));
</script>