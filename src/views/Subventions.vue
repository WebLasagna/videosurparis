<template>
  <header>
    <h1>L'argent des caméras</h1>
    <div>
      <router-link to="/">Paris</router-link>
    </div>
  </header>
  <div id="map" ref="container"></div>
  <div class="legend" v-if="legendData">
    <span class="title">Subventions par habitant</span>
    <div class="legend-scale">
      <div 
        v-for="(item, index) in legendData" 
        :key="index"
        class="legend-item"
        :style="{ backgroundColor: item.color }"
      >
        <span>{{ item.label }}</span>
      </div>
      <span class="discretization">Discrétisation</span>
      <select v-model="discretizationMethod">
        <option>Jenks</option>
        <option>Effectifs égaux</option>
        <option>Amplitudes égales</option>
        <option>Moyenne et écart-type</option>
      </select>
    </div>
  </div>
  <aside v-if="selected">
    <i class="material-icons" @click="selected = null">close</i>
    <h2>{{ selected.commune }}</h2>
    <span><strong>Population :</strong> {{ selected.population?.toLocaleString('fr-FR') }} habitants</span>
    <span><strong>Total des subventions :</strong> {{ selected.total }}</span>
    <span><strong>Par habitant :</strong> {{ formatMoney(selected.spendingPerCapita || 0) }}</span>
    <span><strong>{{ selected.subventions.length }}</strong> subventions accordées</span>
    <div class="subventions">
      <div class="subvention" v-for="subvention in selected.subventions">
        <span><strong>Montant de la subvention :</strong> {{ formatMoney(subvention.montantBaseSubventionnable) }}</span>
        <span><strong>Date :</strong> {{ new Date(subvention.dateRapport).toLocaleDateString('fr') }}</span>
        <span><strong>Nombre de caméras :</strong> {{ subvention.cameras }}</span>
        <p><strong>Description :</strong> {{ subvention.description }}</p>
      </div>
    </div>
  </aside>
  <a class="more-info" @click="showInfoModal = true">Plus d'infos</a>
  <div class="modal infos" v-if="showInfoModal">
    <div class="content">
      <i class="material-icons close" @click="showInfoModal = false">close</i>
      <span class="title">Subventions de la région Île-de-France pour la vidéosurveillance</span>
      <p>Cette carte présente les subventions accordées par la région Île-de-France aux communes pour l'installation ou l'extension de systèmes de vidéosurveillance depuis 2017.</p>
      <p>Les données sont extraites de rapports publics disponibles sur le site de la région Île-de-France. Elles incluent le montant des subventions, le nombre de caméras installées, ainsi que des descriptions des projets financés.</p>
      <p>Notez que l'affichage des données peut comporter des erreurs, leur nettoyage et vérification étant en cours.</p>
    </div>
  </div>
</template>

<script setup>
import mapbox from 'mapbox-gl'
import { onMounted, ref, watch } from 'vue'
import chroma from 'chroma-js'
import * as ss from 'simple-statistics'

mapbox.accessToken = "pk.eyJ1Ijoib2N0YXZlbHIiLCJhIjoiY2xmbXZ1ZjdsMGZvNzN3bzE2a2ZnOGNydiJ9.8d-ClkiE5EBEUZcVNIH57A"

const container = ref(null)

const showInfoModal = ref(false)

const selected = ref(null)
const legendData = ref(null)

const discretizationMethod = ref('Jenks')

function loadDiscretization(method) {
  featuresWithRatio = subventions.filter(f => f.code).map(feature => {
    const totalAmount = feature.subventions.reduce((acc, cur) => acc + cur.montantBaseSubventionnable, 0)
    feature.total = formatMoney(totalAmount)
    feature.totalAmount = totalAmount
    feature.spendingPerCapita = totalAmount / feature.population
    return {
      type: 'Feature',
      geometry: feature.geometry,
      properties: feature
    }
  })

  const values = featuresWithRatio.map(f => f.properties.spendingPerCapita)

  let breaks = []
  switch(method) {
    case 'Jenks':
      breaks = ss.jenks(values, 5)
      break
    case 'Amplitudes égales':
      breaks = ss.equalIntervalBreaks(values, 5)
      break
    case 'Moyenne et écart-type':
      const mean = ss.mean(values)
      const stdDev = ss.standardDeviation(values)
      breaks = [
        Math.min(...values),
        mean - stdDev,
        mean,
        mean + stdDev,
        Math.max(...values)
      ]
      break
    case 'Effectifs égaux':
      const sortedValues = [...values].sort((a, b) => a - b)
      breaks = ss.quantile(sortedValues, [0, 0.2, 0.4, 0.6, 0.8, 1])
      break
  }

  console.log('breaks', breaks)
  const colorScale = chroma.scale('YlOrRd').classes(breaks)

  featuresWithRatio = featuresWithRatio.map(f => {
    const value = f.properties.spendingPerCapita
    const color = colorScale(value).hex()
    return {
      ...f,
      properties: {
        ...f.properties,
        color
      }
    }
  })

  legendData.value = breaks.slice(0, -1).map((b, i) => {
    const nextB = breaks[i + 1]
    return {
      label: formatMoney(Math.round(b)),
      color: colorScale((b + nextB) / 2).hex()
    }
  })

  map.getSource('subventions').setData({
    type: 'FeatureCollection',
    features: featuresWithRatio
  })
}

watch(discretizationMethod, (newMethod) => {
  loadDiscretization(newMethod)
})

function formatMoney(value) {
  return value?.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })
}

let featuresWithRatio, subventions, map

onMounted(async () => {
  map = new mapbox.Map({
    container: container.value,
    style: 'mapbox://styles/mapbox/light-v11',
    center: [2.3522, 48.696],
    zoom: 8.35,
    language: 'fr'
  })

  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && selected.value) {
      selected.value = null
    }
    else if(e.key === 'Escape' && showInfoModal.value) {
      showInfoModal.value = false
    }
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
    subventions = await fetch('/subventions-grouped.json').then(res => res.json())
    const communes = await fetch('/idf-cities.geojson').then(res => res.json())
    subventions = subventions.map(i => {
      const commune = communes.features.find(c => c.properties.code === i.code)
      if(commune) {
        i.geometry = commune.geometry
        i.commune = commune.properties.nom
        i.population = commune.properties.population || 0
      }
      i.subventions = i.subventions.filter(s => s.cameras).sort((a, b) => new Date(b.dateRapport) - new Date(a.dateRapport))
      return i
    }).filter(i => i.subventions.length && i.population > 0)

    map.addSource('subventions', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: []
      }
    })

    loadDiscretization(discretizationMethod.value)

    map.addLayer({
      id: 'subventions-layer',
      type: 'fill',
      source: 'subventions',
      paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': 0.7,
        'fill-outline-color': '#333333'
      }
    })

    map.addLayer({
      id: 'subventions-commune-labels',
      type: 'symbol',
      source: 'subventions',
      layout: {
        'text-field': '{commune}',
        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 12],
        'text-offset': [0, 1],
        'text-anchor': 'top'
      },
      paint: {
        'text-color': '#000000',
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1
      },
      minzoom: 8.5
    })

    map.addLayer({
      id: 'total-subvention-labels',
      type: 'symbol',
      source: 'subventions',
      layout: {
        'text-field': '{total}',
        'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 6, 7, 12, 12],
        'text-offset': [0, -1],
        'text-anchor': 'bottom'
      },
      paint: {
        'text-color': '#757575',
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1
      },
      minzoom: 9.5
    })
    map.addLayer({
      id: 'subventions-count-labels',
      type: 'symbol',
      source: 'subventions',
      layout: {
        'text-field': ['concat', ['length', ['get', 'subventions']], ' subv.'],
        'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
        'text-size': 10,
        'text-offset': [0, 0],
        'text-anchor': 'center'
      },
      paint: {
        'text-color': '#555555',
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1
      },
      minzoom: 10.5
    })

    map.on('click', 'subventions-layer', (e) => {
      const properties = e.features[0].properties
      properties.subventions = JSON.parse(properties.subventions)
      
      selected.value = properties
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

.more-info {
  position: absolute;
  bottom: 45px;
  right: 20px;
  z-index: 1;
  background-color: #fff;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid #ccc;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.legend {
  position: absolute;
  bottom: 0;
  left: 0;
  margin: 0 0 50px 12px;
  background: white;
  padding: 1rem;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0,0,0,0.3);
  min-width: 200px;
  z-index: 1;

  .title {
    display: block;
    margin-bottom: 12px;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .legend-scale {
    display: flex;
    flex-direction: column;
    gap: 2px;

    .discretization {
      margin: 10px 0 3px;
      font-weight: 500;
    }
  }

  .legend-item {
    display: flex;
    align-items: center;
    height: 25px;
    padding: 0 8px;
    border-radius: 2px;

    span {
      font-size: 0.8rem;
      font-weight: 500;
      color: #fff;
    }

    &:first-child {
      span {
        color: #000;
      }
    }
  }
}

aside {
  position: absolute;
  bottom: 0;
  right: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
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

  span {
    margin: 6px 0;
    line-height: 1.4;
  }

  .subventions {
    margin-top: 10px;
    border-top: 1px solid #ccc;
    padding-top: 10px;
    max-height: 300px;
    overflow-y: auto;

    .subvention {
      margin-bottom: 10px;
      padding-bottom: 10px;
    
      &:not(:last-child) {
        border-bottom: 1px solid #eee;
      }

      span {
        display: block;
        margin: 4px 0;
      }

      p {
        margin: 4px 0;
        font-size: 0.9rem;
      }
    }
  }
}
</style>