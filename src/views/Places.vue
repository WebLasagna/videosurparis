<template>
  <header>
    <h1>Lieux utilisant la vidéosurveillance à Paris</h1>
    <div>
      <router-link to="/">Accueil</router-link>
    </div>
  </header>
  <div id="map" ref="container"></div>
  <aside v-if="selected">
    <i class="material-icons" @click="selected = null">close</i>
    <h2>{{ selected.company }}</h2>
    <p><strong>Nom :</strong> {{ selected.name }}</p>
    <p><strong>Fonction :</strong> {{ selected.role }}</p>
    <p><strong>Adresse :</strong> {{ selected.address }}</p>
    <p><strong>Arrondissement :</strong> {{ selected.arrondissement }}</p>
    <p><strong>Date :</strong> {{ selected.date }}</p>
    <p><strong>Périmètre :</strong> {{ selected.perimeter }}</p>
  </aside>
</template>

<script setup>
import mapbox from 'mapbox-gl'
import { onMounted, ref } from 'vue'

mapbox.accessToken = "pk.eyJ1Ijoib2N0YXZlbHIiLCJhIjoiY2xmbXZ1ZjdsMGZvNzN3bzE2a2ZnOGNydiJ9.8d-ClkiE5EBEUZcVNIH57A"

const container = ref(null)
const selected = ref(null)

onMounted(async () => {
  const map = new mapbox.Map({
    container: container.value,
    style: 'mapbox://styles/mapbox/light-v11',
    center: [2.3522, 48.8566],
    zoom: 11,
    language: 'fr'
  })

  map.addControl(new mapbox.NavigationControl())
  map.addControl(new mapbox.FullscreenControl())
  map.addControl(new mapbox.GeolocateControl({
    positionOptions: {
      enableHighAccuracy: true
    },
    trackUserLocation: true
  }))
  map.addControl(new mapbox.ScaleControl({
    maxWidth: 80,
    unit: 'metric'
  }))

  map.on('load', async () => {
    const authorizations = await fetch('/authorizations.geojson').then(res => res.json())

    map.addSource('places', {
      type: 'geojson',
      data: authorizations
    })

    map.addLayer({
      id: 'places-layer',
      type: 'circle',
      source: 'places',
      paint: {
        'circle-radius': 6,
        'circle-color': '#ff6b6b',
        'circle-opacity': 0.8,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    })

    map.on('click', 'places-layer', (e) => {
      selected.value = e.features[0].properties
    })

    map.on('mouseenter', 'places-layer', () => {
      map.getCanvas().style.cursor = 'pointer'
    })

    map.on('mouseleave', 'places-layer', () => {
      map.getCanvas().style.cursor = ''
    })
  })
})
</script>

<style lang="scss" scoped>
header {
  position: absolute;
  top: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 1;
  padding: 1rem;
  width: calc(100% - 2rem);

  h1 {
    margin: 0;
    cursor: pointer;
  }

  div {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-right: 50px;

    a {
      display: block;
    }
  }
}

#map {
  width: 100vw;
  height: 100vh;
}

aside {
  position: absolute;
  bottom: 0;
  right: 0;
  margin: 30px 12px;
  background: white;
  padding: 1rem;
  border-radius: 0.5rem;
  box-shadow: 0 0 10px rgba(0,0,0,0.3);
  max-width: 370px;

  i {
    position: absolute;
    top: 8px;
    right: 8px;
    cursor: pointer;
  }

  h2 {
    margin: 0;
  }

  p {
    margin: 6px 0;
    max-height: 300px;
    overflow-y: auto;
    line-height: 1.4;
  }
}
</style>