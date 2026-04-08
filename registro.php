<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Crear Usuarios</title>
    <style>
        /* Estilos generales */
        body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 500px;
            margin: 50px auto;
            background-color: white;
            padding: 20px;
            border-radius: 5px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        label {
            display: block;
            margin-bottom: 10px;
            font-weight: bold;
        }
        input[type="text"], input[type="password"], select {
            width: calc(100% - 40px);
            padding: 10px;
            margin-bottom: 20px;
            border: 1px solid #ccc;
            border-radius: 5px;
        }
        .password-container {
            position: relative;
        }
        .toggle-password {
            position: absolute;
            right: 10px;
            top: 50%;
            transform: translateY(-50%);
            cursor: pointer;
            font-size: 18px;
            color: #007bff;
        }
        button {
            width: 100%;
            padding: 10px;
            background-color: #007bff;
            border: none;
            color: white;
            font-size: 16px;
            cursor: pointer;
            border-radius: 5px;
            margin: 10px 0;
        }
        button:hover {
            background-color: #0056b3;
        }
        .hidden {
            display: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <h2>Crear Nuevo Usuario</h2>
        <form id="userForm" action="crear_usuario.php" method="POST">
            <label for="username">Nombre de usuario:</label>
            <input type="text" id="username" name="username" required>

            <label for="rol">Rol:</label>
            <select id="rol" name="rol" required>
                <option value="usuario">Usuario</option>
                <option value="supervisor">Supervisor</option>
            </select>

            <!-- Campos adicionales para Usuario y Supervisor -->
            <div id="areaFields">
                <label for="area">Áreas:</label>
                <select id="area" name="area[]" multiple required>
                    <option value="">Seleccione un área</option>
                    <?php
                    // Conectar a la base de datos
                    include 'conexion.php';
                    
                    // Obtener áreas
                    $areas_query = "SELECT id, nombre_area FROM areas";
                    $areas_result = $conn->query($areas_query);

                    if ($areas_result->num_rows > 0) {
                        while ($row = $areas_result->fetch_assoc()) {
                            echo "<option value='" . $row['id'] . "'>" . $row['nombre_area'] . "</option>";
                        }
                    }
                    ?>
                </select>

                <!-- Botón para crear nueva área -->
                <button type="button" id="crearAreaBtn">Crear nueva área</button>

                <!-- Campo de entrada para la nueva área, oculto inicialmente -->
                <div id="nuevaAreaContainer" class="hidden">
                    <label for="nueva_area">Nombre del área nueva:</label>
                    <input type="text" id="nueva_area" name="nueva_area">
                    <button type="button" id="guardarNuevaAreaBtn">Guardar área</button>
                </div>
            </div>

            <!-- Campos adicionales para Supervisor -->
            <div id="supervisorFields" class="hidden">
                <label for="password">Contraseña:</label>
                <div class="password-container">
                    <input type="password" id="password" name="password" required>
                    <span class="toggle-password" onclick="togglePassword('password')">👁️</span>
                </div>

                <label for="confirm_password">Confirmar Contraseña:</label>
                <div class="password-container">
                    <input type="password" id="confirm_password" name="confirm_password" required>
                    <span class="toggle-password" onclick="togglePassword('confirm_password')">👁️</span>
                </div>
            </div>

            <button type="submit">Crear Usuario</button>

            <p id="error_message" class="error" style="display: none;">Las contraseñas no coinciden.</p>
        </form>
    </div>

    <script>
        // Capturar los elementos HTML
        const rolSelect = document.getElementById('rol');
        const supervisorFields = document.getElementById('supervisorFields');
        const passwordInput = document.getElementById('password');
        const confirmPasswordInput = document.getElementById('confirm_password');
        const errorMessage = document.getElementById('error_message');
        const crearAreaBtn = document.getElementById('crearAreaBtn');
        const nuevaAreaContainer = document.getElementById('nuevaAreaContainer');
        const guardarNuevaAreaBtn = document.getElementById('guardarNuevaAreaBtn');
        const areaSelect = document.getElementById('area');
        const nuevaAreaInput = document.getElementById('nueva_area');

        // Mostrar/Ocultar campos según el rol
        function toggleFields() {
            if (rolSelect.value === 'usuario') {
                supervisorFields.classList.add('hidden');
                passwordInput.required = false;
                confirmPasswordInput.required = false;
            } else if (rolSelect.value === 'supervisor') {
                supervisorFields.classList.remove('hidden');
                passwordInput.required = true;
                confirmPasswordInput.required = true;
            }
        }

        // Mostrar el campo de entrada para la nueva área
        crearAreaBtn.addEventListener('click', function() {
            nuevaAreaContainer.classList.remove('hidden');
        });

        // Guardar el área nueva usando AJAX
        guardarNuevaAreaBtn.addEventListener('click', function() {
            const nuevaArea = nuevaAreaInput.value.trim();
            if (nuevaArea === "") {
                alert("Por favor, ingrese un nombre para el área.");
                return;
            }

            // Crear objeto XMLHttpRequest
            const xhr = new XMLHttpRequest();
            xhr.open("POST", "crear_area.php", true);
            xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4 && xhr.status === 200) {
                    // Añadir la nueva área al dropdown y seleccionarla
                    const newOption = document.createElement("option");
                    newOption.value = xhr.responseText; // Asumimos que devuelve el ID de la nueva área
                    newOption.textContent = nuevaArea;
                    areaSelect.appendChild(newOption);
                    areaSelect.value = xhr.responseText;

                    // Limpiar y ocultar el campo de entrada
                    nuevaAreaInput.value = "";
                    nuevaAreaContainer.classList.add('hidden');
                }
            };

            // Enviar datos de la nueva área al servidor
            xhr.send("nombre_area=" + encodeURIComponent(nuevaArea));
        });

        // Función para alternar la visibilidad de las contraseñas
        function togglePassword(inputId) {
            const input = document.getElementById(inputId);
            if (input.type === "password") {
                input.type = "text";
            } else {
                input.type = "password";
            }
        }

        // Validar contraseñas coincidentes
        document.getElementById('userForm').addEventListener('submit', function(event) {
            if (rolSelect.value === 'supervisor') {
                const password = passwordInput.value;
                const confirmPassword = confirmPasswordInput.value;

                if (password !== confirmPassword) {
                    event.preventDefault(); // Evitar envío
                    errorMessage.textContent = 'Las contraseñas no coinciden.';
                    errorMessage.style.display = 'block';
                }
            }
        });

        // Ejecutar función al cargar la página
        rolSelect.addEventListener('change', toggleFields);
        toggleFields();
    </script>
</body>
</html>