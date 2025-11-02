(function() {

    const lat = document.querySelector('#lat').value || -11.9400934;
    const lng = document.querySelector('#lng').value || -77.0594073;
    const mapa = L.map('mapa').setView([lat, lng ], 15);
    let marker;

    //Utilizar Provider y Geocoder
    const geocodeService = L.esri.Geocoding.geocodeService();

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapa);

    //El pin

    marker = new L.marker([lat, lng], {
        draggable: true,
        autoPan: true
    })
    .addTo(mapa)

    //Detectar el movimeinto del pin
    marker.on('moveend', function(e){
        marker= e.target
        const posicion = marker.getLatLng()
        //posicionar y centrar segun la lat y lng que le indiques
        mapa.panTo(new L.LatLng(posicion.lat,posicion.lng))

        //Obtener la informacion de las calles al soltar el pin
        geocodeService.reverse().latlng(posicion, 15).run(function(error,resultado){
            console.log(resultado)
            marker.bindPopup(resultado.address.LongLabel).openPopup()
            //lenar campos
            document.querySelector('.calle').textContent = resultado?.address?.Address ?? '';
            document.querySelector('#calle').value = resultado?.address?.Address ?? '';
            document.querySelector('#lat').value = resultado?.latlng?.lat ?? '';
            document.querySelector('#lng').value = resultado?.latlng?.lng ?? '';
        })
    })
})()