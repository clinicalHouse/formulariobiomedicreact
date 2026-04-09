document.getElementById('parte1-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const fecha = document.getElementById('fecha').value;
    const responsable = document.getElementById('responsable').value;
    const aseoRutinario = document.querySelector('input[name="aseo_rutinario"]:checked').value;

    fetch('guardar_parte1.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fecha, responsable, aseo_rutinario: aseoRutinario })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Formulario enviado correctamente. Esperando que el supervisor lo complete.');
            document.getElementById('parte1-form').reset();
        } else {
            alert('Error al enviar el formulario.');
        }
    })
    .catch(error => console.error('Error:', error));
});
