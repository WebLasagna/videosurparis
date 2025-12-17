<template>
  <div class="animation-title" v-if="animation.show">
    <span class="year" v-if="animation.date">{{ animation.date }}</span>
    <span class="type" v-else-if="animation.type">{{ animation.type }}</span>
    <span class="content">{{ animation.content }}</span>
    <img v-if="animation.img" :src="animation.img" :alt="animation.type" />
  </div>
  <header v-else>
    <h1>Vidéosurveillance à Paris</h1>
    <div>
      <a @click="mapType = 'district2'" v-if="mapType !== 'district2'">Évolution/secteur</a>
      <a @click="mapType = 'global'" v-if="mapType !== 'global'">Global</a>
      <a @click="mapType = 'voronoi'" v-if="mapType !== 'voronoi'">Voronoi</a>
      <!-- <a @click="mapType = 'nearest'" v-if="mapType !== 'nearest'">Nearest</a> -->
      <a @click="mapType = 'cluster'" v-if="mapType !== 'cluster'">Cluster</a>
      <select @change="handleAnimationSelect" v-if="mapType === 'global' || mapType === 'voronoi'">
        <option value="">Animation</option>
        <option value="global">Global</option>
        <option value="voronoi">Voronoi</option>
        <option value="typologie">Typologie</option>
      </select>
    </div>
    <!-- <div>
      <router-link to="/subventions">Subventions en IdF</router-link>
    </div> -->
  </header>
  <div id="map" ref="container"></div>
  <div class="data" v-if="dataDisplay.show">
    <i class="material-icons close" @click="dataDisplay.show = false">close</i>
    <pre v-html="dataDisplay.content"></pre>
  </div>
  <div class="slider" v-if="slider.show">
    <span class="title">Faites glisser pour voir l'évolution de l'implantation des caméras</span>
    <div>
      <span>{{ slider.date }}</span>
      <div class="range">
        <input type="range" min="0" max="25" step="1" v-model="slider.value" list="ticks">
        <datalist id="ticks">
          <option
            v-for="i in 13"
            :key="i"
            :value="(i - 1) * 2"
          >{{ 2012 + (i - 1) }}</option>
        </datalist>
      </div>
    </div>
  </div>
  <footer v-if="!hideLegend">
    <span class="title" @click="showLegend = !showLegend">Types de caméras <i class="material-icons" v-if="showLegend">expand_less</i><i class="material-icons" v-else>expand_more</i></span>
    <div v-if="showLegend">
      <ul>
        <li @click="filter('dome')" :class="{selected: currentFilter === 'dome'}"><span class="circle dome"></span>Dôme</li>
        <li @click="filter('ptz5')" :class="{selected: currentFilter === 'ptz5'}"><span class="circle ptz5"></span>Multi-dôme (5)</li>
        <li @click="filter('lampptz5')" :class="{selected: currentFilter === 'lampptz5'}"><span class="circle lampptz5"></span>Multi-dôme lampe (4 + 1)</li>
        <li @click="filter('ptz4p1')" :class="{selected: currentFilter === 'ptz4p1'}"><span class="circle ptz4p1"></span>Multi-dôme (4 + 1)</li>
        <li @click="filter('anpr')" :class="{selected: currentFilter === 'anpr'}"><span class="circle anpr"></span>Lecture d'immatriculations</li>
        <li @click="filter('habMairie')" :class="{selected: currentFilter === 'habMairie'}"><span class="circle hab-mairie"></span>Caméra visible par la mairie</li>
        <li @click="filter('impossible')" :class="{selected: currentFilter === 'impossible'}"><span class="circle undefined"></span>Inconnu</li>
      </ul>
      <!-- <span v-if="cameras">{{ cameras.filter(c => c.coords).length }} caméras localisées sur {{ cameras.length }}</span>
      <br>
      <span v-if="cameras">{{ cameras.filter(c => c.type).length }} caméras catégorisées</span>
      <div class="heatmap-toggle">
        <input type="checkbox" id="heatmap-toggle" @change="toggleHeatmap">
        <label for="heatmap-toggle">Afficher la heatmap</label>
      </div> -->
      <!-- <a class="show-itinerary" @click="showItinerary = !showItinerary"><i class="material-icons">directions</i> Caméras par itinéraire</a>
      <span class="credits">Créé par <a href="https://octave.cafe" target="_blank">Octave</a></span> -->
    </div>
  </footer>
  <div class="categorize" v-if="devMode && nextCamera">
    <span @click="zoomTo(nextCamera.coords)">#{{ nextCamera.number }} ({{ nextCamera.address }})</span>
    <select v-model="newCameraType">
      <option value="dome">Dôme</option>
      <option value="ptz5">Multi-dôme (5)</option>
      <option value="lampptz5">Multi-dôme lampe (4 + 1)</option>
      <option value="ptzx">Multi-dôme circu</option>
      <option value="ptz4p1">Multi-dôme (4 + 1)</option>
      <option value="ptz5x2">Multi-dôme (5 x 2)</option>
      <option value="impossible">Impossible à catégoriser</option>
    </select>
    <div>
      <button @click="openCam(nextCamera.coords)">Catégoriser</button>
      <button @click="exportCam()">Exporter JSON</button>
    </div>
  </div>
  <div class="itinerary" v-if="showItinerary">
    <span class="title">Nombre de caméras sur un itinéraire</span>
    <div class="field">
      <label for="from">De :</label>
      <input type="text" id="from" v-model="itinerary.from.raw" @input="searchPlace('from')" placeholder="Point de départ">
    </div>
    <div class="field">
      <label for="to">À :</label>
      <input type="text" id="to" v-model="itinerary.to.raw" @input="searchPlace('to')" placeholder="Point d'arrivée">
    </div>
    <div class="results" v-if="itinerary.search.results">
      <div class="result" v-for="result in itinerary.search.results" :key="result.place_id" @click="selectResult(result)">
        <span v-html="formatResult(result)"></span>
      </div>
    </div>
    <button @click="calculateItinerary()" :disabled="!itinerary.from.selected || !itinerary.to.selected">Calculer</button>
    <div v-if="itinerary.cameras">
      <span class="camera-count">{{ itinerary.cameras.length }} caméras sur le trajet</span>
      <span class="type" v-for="type in ['dome', 'ptz5', 'lampptz5', 'ptz4p1']" :key="type">
        {{ itinerary.cameras.filter(c => c.type === type).length }} {{ type === 'dome' ? 'Dôme' : type === 'ptz5' ? 'Multi-dôme (5)' : type === 'lampptz5' ? 'Multi-dôme lampe (4 + 1)' : type === 'ptz4p1' ? 'Multi-dôme (4 + 1)' : type }}
      </span>
    </div>
  </div>
  <!-- <a class="more-info" @click="showInfoModal = true">Plus d'infos</a> -->
  <div class="modal infos" v-if="showInfoModal">
    <div class="content">
      <i class="material-icons close" @click="showInfoModal = false">close</i>
      <span class="title">Vidéosurveillance à Paris</span>
      <p>Les données présentées sont issues de la <a href="https://www.prefecturedepolice.interieur.gouv.fr/sites/default/files/Documents/2025_06_19_liste_des_cameras_publiques.pdf" target="_blank">liste publique</a> des "sites de prise de vue du PVPP" (plan de vidéoprotection pour Paris).</p>
      <p>Une typologie des caméras a été réalisée à partir de l'observation individuelle de chaque caméra, en exploitant les images disponibles sur Google Street View. Certaines caméras n'ont pas pu être catégorisées faute d'images disponibles.</p>
      <div class="types">
        <div class="type">
          <img src="../assets/dome.svg" alt="Dôme">
          <span class="name">Dôme</span>
          <span class="count">({{ cameras.filter(c => c.type === 'dome').length }} sur {{ camTotalCount = cameras.filter(c => c.type).length }})</span>
        </div>
        <div class="type">
          <img src="../assets/ptz5-nh.svg" alt="Multi-dôme (5)">
          <span class="name">Multi-dôme (5)</span>
          <span class="count">({{ cameras.filter(c => c.type === 'ptz5').length }} installées)</span>
        </div>
        <div class="type">
          <img src="../assets/lampptz.svg" alt="Multi-dôme lampe (4 + 1)">
          <span class="name">Multi-dôme lampe (4 + 1)</span>
          <span class="count">({{ cameras.filter(c => c.type === 'lampptz5').length }} installées)</span>
        </div>
        <div class="type">
          <img src="../assets/ptz4p1.svg" alt="Multi-dôme (4 + 1)">
          <span class="name">Multi-dôme (4 + 1)</span>
          <span class="count">({{ cameras.filter(c => c.type === 'ptz4p1').length }} installées)</span>
        </div>
      </div>
      <p>Les caméras installée entre 2012 et 2019 étaient déjà géocodées dans un jeu de données mis à disposition par la préfecture de police. Le reste des caméras a été géocodé manuellement, à l'aide de Street View et de relevés de terrain.</p>
      <p>La vidéosurveillance a été instaurée en 1995 en France, puis a été remplacée par l'euphémisme de "vidéoprotection" par la loi du 14 mars 2011 (dite LOPPSI2). À Paris, un plan à été élaboré par la préfecture de police pour installer 1000 caméras sur la voie publique, s'ajoutant aux 293 caméras déjà existantes. Le système de vidéosurveillance a été intégralement livré le 21/06/2012 et continue d'évoluer depuis lors, avec près de 2000 caméras en service aujourd'hui.</p>
      <p>La moitié des caméras sont visibles par les agents habilités de la Mairie de Paris, qui utilisent images pour procdéder à des vidéo-verbalisations.</p>
      <p>Les images sont stockées pendant 30 jours puis effacées, sauf en cas de mise sous scellé numérique pour servir de preuve.</p>
      <p>D'après le comité d'éthique du PVPP, le système est hautement sécurisé, avec un masquage des "zones privatives, telles que les façades d'immeuble".</p>
      <p>En 2017, le projet Grand Entretien Renouvellement (GER) a été mis en place pour moderniser le système en remplaçant les caméras obsolètes, notamment pour palier à la définition réduite des anciennes caméras.</p>
      <figure>
        <img src="../assets/pvpp2.jpg" alt="Schéma du Plan de Vidéoprotection pour Paris">
        <figcaption>Poste de commande des caméras</figcaption>
      </figure>
      <figure>
        <img src="../assets/explication-pvpp.png" alt="Schéma du fonctionnement du Plan de Vidéoprotection pour Paris">
        <figcaption>Fonctionnement du système du PVPP</figcaption>
      </figure>
    </div>
  </div>
</template>

<script setup>
import mapbox from 'mapbox-gl'
import * as turf from '@turf/turf'
import { nextTick, onMounted, ref, watch } from 'vue'
import * as d3 from 'd3'
import chroma from 'chroma-js'
import * as ss from 'simple-statistics'

mapbox.accessToken = "pk.eyJ1Ijoib2N0YXZlbHIiLCJhIjoiY2xmbXZ1ZjdsMGZvNzN3bzE2a2ZnOGNydiJ9.8d-ClkiE5EBEUZcVNIH57A"

const container = ref(null)

const isMobile = window.innerWidth <= 768
const showLegend = ref(isMobile ? false : true)
const hideLegend = ref(false)

const showInfoModal = ref(false)

const mapType = ref('global')

const dataDisplay = ref({
  show: false,
  content: ''
})

let camerasSource = ref(null)
let cameras = ref([])

function toggleHeatmap(e) {
  const visibility = e.target.checked ? 'visible' : 'none'
  map.setLayoutProperty('cameras-heatmap', 'visibility', visibility)
}

const nextCamera = ref(null)

const showItinerary = ref(false)

const devMode = location.hostname === 'localhost'

const itinerary = ref({
  from: {
    raw: '',
    selected: null
  },
  to: {
    raw: '',
    selected: null
  },
  search: {
    type: null,
    results: null
  },
  cameras: null
})

const currentFilter = ref(null)
function filter(type) {
  let filterValue
  if (currentFilter.value === type) {
    filterValue = null
    currentFilter.value = null
  } else {
    currentFilter.value = type
  }
  
  // Get filtered cameras based on slider value
  const year = 2012 + Math.floor(slider.value.value / 2)
  const month = slider.value.value % 2 === 0 ? '01' : '07'
  const cutoffDate = new Date(`${year}-${month}-01`)
  const filteredCameras = cameras.value.filter(camera => {
    const commissioningDate = new Date(camera.commissioning)
    return commissioningDate <= cutoffDate
  })
  
  // Create combined filter
  let combinedFilter = ['in', ['get', 'id'], ['literal', filteredCameras.map(c => c.id)]]
  
  if (currentFilter.value) {
    let typeFilter
    if (currentFilter.value === 'habMairie') {
      typeFilter = ['==', ['get', 'habMairie'], true]
    } else {
      typeFilter = ['==', ['get', 'type'], currentFilter.value]
    }
    combinedFilter = ['all', combinedFilter, typeFilter]
  }
  
  const layers = ['cameras', 'cameras-labels', 'cameras-commissioning-date', 'cameras-heatmap']
  layers.forEach(layerID => map.setFilter(layerID, combinedFilter))
}

let searchTimeout = null
function searchPlace(type) {
  if(searchTimeout) {
    clearTimeout(searchTimeout)
  }

  const center = map.getCenter()

  searchTimeout = setTimeout(async () => {
    const query = type === 'from' ? itinerary.value.from.raw : itinerary.value.to.raw
    if(!query || query === '') {
      if(type === 'from') itinerary.value.from.selected = null
      else if(type === 'to') itinerary.value.to.selected = null
      itinerary.value.search = {
        type: null,
        results: null
      }
      return
    }
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lang=fr&lat=${center.lat}&lon=${center.lng}`)
    const data = await res.json()
    itinerary.value.search = {
      type: type,
      results: data.features
    }
  }, 300)
}

function formatResultold(result, address) {
  let text = address ? result.address.house_number || '' : result.name || result.address.house_number
  if(result.address.road) text = (text.length ? text +  ', ' : '') + result.address.road
  if(result.address.city || result.address.town || result.address.hamlet) text += (text.length ? ', ' : '') + (result.address.city || result.address.town || result.address.hamlet)
  return text
}

function postcodeToDistrict(p) {
  p = +p;
  return p >= 75001 && p <= 75020 ? p %
    100 : null
}

function formatResult(result, address, noHTML) {
  let text = address ? result.properties.housenumber || '' : result.properties.name || result.properties.housenumber
  if(result.properties.street) text = (text.length ? text +  ', ' : '') + result.properties.street
  if(result.properties.postcode.startsWith('75')) text += `, ${postcodeToDistrict(result.properties.postcode)}${noHTML ? 'ème' : '<sup>ème</sup>'}`
  else if(result.properties.city || result.properties.town || result.properties.hamlet) text += (text.length ? ', ' : '') + (result.properties.city || result.properties.town || result.properties.hamlet)
  return text
}

function selectResult(result) {
  if(itinerary.value.search.type === 'from') {
    itinerary.value.from = {
      raw: formatResult(result, false, true),
      selected: result
    }
  } else if(itinerary.value.search.type === 'to') {
    itinerary.value.to = {
      raw: formatResult(result, false, true),
      selected: result
    }
  }
  itinerary.value.search = {
    type: null,
    results: null
  }
}

function calculateItinerary() {
  if(!itinerary.value.from.selected || !itinerary.value.to.selected) return
  const fromCoords = itinerary.value.from.selected.geometry.coordinates
  const toCoords = itinerary.value.to.selected.geometry.coordinates
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/driving/${fromCoords[0]},${fromCoords[1]};${toCoords[0]},${toCoords[1]}?overview=full&geometries=geojson`
  fetch(url)
    .then(res => res.json())
    .then(data => {
      const route = data.routes[0]
      /* show start and end points with circle + label */
      const startEndGeoJSON = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: fromCoords
            },
            properties: {
              title: 'Départ'
            }
          },
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: toCoords
            },
            properties: {
              title: 'Arrivée'
            }
          }
        ]
      }
      if(map.getSource('itinerary-start-end')) {
        map.getSource('itinerary-start-end').setData(startEndGeoJSON)
      } else {
        map.addSource('itinerary-start-end', {
          type: 'geojson',
          data: startEndGeoJSON
        })
        map.addLayer({
          id: 'itinerary-start-end',
          type: 'circle',
          source: 'itinerary-start-end',
          paint: {
            'circle-radius': 4,
            'circle-color': '#1976d2',
            'circle-stroke-color': '#fff',
            'circle-stroke-width': 2
          }
        })
        map.addLayer({
          id: 'itinerary-start-end-labels',
          type: 'symbol',
          source: 'itinerary-start-end',
          layout: {
            'text-field': '{title}',
            'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 16, 14],
            'text-anchor': 'top',
            'text-offset': [
              'interpolate',
              ['linear'],
              ['zoom'],
              0, [0, 0.5],
              18, [0, 1],
            ],
            'icon-allow-overlap': true
          },
          paint: {
            'text-halo-color': '#fff',
            'text-halo-width': 0.8
          }
        })
      }
      if(map.getSource('itinerary')) {
        map.getSource('itinerary').setData({
          type: 'Feature',
          geometry: route.geometry
        })
      } else {
        map.addSource('itinerary', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: route.geometry
          }
        })
        map.addLayer({
          id: 'itinerary-line',
          type: 'line',
          source: 'itinerary',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#1976d2',
            'line-width': 6,
            'line-opacity': 0.8
          }
        })
      }
      map.fitBounds([
        fromCoords,
        toCoords
      ], {
        padding: 50
      })

      const buffer = turf.buffer(route.geometry, 0.05, { units: 'kilometers' })
      if(map.getSource('itinerary-buffer')) {
        map.getSource('itinerary-buffer').setData(buffer)
      } else {
        map.addSource('itinerary-buffer', {
          type: 'geojson',
          data: buffer
        })
        map.addLayer({
          id: 'itinerary-buffer-fill',
          type: 'fill',
          source: 'itinerary-buffer',
          layout: {},
          paint: {
            'fill-color': '#1976d2',
            'fill-opacity': 0.2
          }
        })
      }

      const camerasInBuffer = cameras.value.filter(camera => {
        if(!camera.coords) return false
        const point = turf.point(camera.coords)
        return turf.booleanPointInPolygon(point, buffer)
      })

      itinerary.value.cameras = camerasInBuffer
    })
}

/* - Calcul pour chaque nouvelle caméra de la distance à la caméra la plus proche */
function calculate() {
  const newCameras = camerasSource.value.filter(c => c.coords && c.source === 'pvpp')
  newCameras.forEach(camera => {
    /* tcameras are cameras that existed when the camera was created */
    const tCameras = newCameras.filter(c => {
      if(!c.commissioning) return false
      const commissioningDate = new Date(c.commissioning)
      const cameraCommissioningDate = new Date(camera.commissioning)
      return commissioningDate <= cameraCommissioningDate && c.id !== camera.id
    })
    if(!tCameras.length) return camera.nearestCameraID = null
    const nearest = turf.nearestPoint(turf.point(camera.coords), turf.featureCollection(tCameras.map(c => turf.point(c.coords))))
    camera.nearest = {
      id: tCameras[nearest.properties.featureIndex]?.id,
      distance: nearest.properties.distanceToPoint
    }
  })
  console.log(newCameras)
}

const slider = ref({
  show: true,
  value: 26,
  date: '07/2024',
  cameraCount: 100
})

const animation = ref({
  show: false,
  date: '',
  type: '',
  content: ''
})

function handleAnimationSelect(event) {
  const value = event.target.value
  if(value === 'global') {
    startAnimation()
  } else if(value === 'voronoi') {
    startVoronoiAnimation()
  }
  else if(value === 'typologie') {
    startTypologieAnimation()
  }
  event.target.value = ''
}

function startTypologieAnimation() {
  animation.value.show = true
  hideLegend.value = true
  slider.value.show = false
  
  const types = ['dome', 'ptz5', 'lampptz5', 'ptz4p1', 'anpr', 'habMairie', 'impossible']
  let index = 0
  const interval = setInterval(() => {
    const type = types[index]
    const count = cameras.value.filter(c => c.type === type || (type === 'habMairie' && c.habMairie)).length

    map.setFilter('cameras', type === 'habMairie' ? ['==', ['get', 'habMairie'], true] : ['==', ['get', 'type'], type])
    
    animation.value.type = type === 'habMairie' ? 'Visible par la mairie' : type === 'impossible' ? 'Inconnu' : type === 'dome' ? 'Dôme' : type === 'ptz5' ? 'Multi-dôme (5)' : type === 'lampptz5' ? 'Multi-dôme lampe (4 + 1)' : type === 'ptz4p1' ? 'Multi-dôme (4 + 1)' : type === 'anpr' ? "Lecture d'immatriculations" : type
    animation.value.content = `${count} caméras`

    /* for types: dome, ptz5, lampptz5, ptz4p1, show the svg icon in top right corner */

    if(['dome', 'ptz5', 'lampptz5', 'ptz4p1'].includes(type)) {
      animation.value.img = `/models/${type}.svg`
    } else {
      animation.value.img = null
    }
    
    index++
    if(index >= types.length) {
      clearInterval(interval)
      setTimeout(() => {
        animation.value.show = false
        hideLegend.value = false
        slider.value.show = true
        map.setFilter('cameras', null)
      }, 2000)
    }
  }, 2000)
}

async function startVoronoiAnimation() {
  animation.value.show = true
  hideLegend.value = true
  slider.value.show = false
  
  let year = 2013
  const interval = setInterval(async () => {
    const res = await fetch(`/voronoi/voronoi-cameras-${year}.geojson`)
    const data = await res.json()
    
    if(map.getSource('voronoi')) {
      map.getSource('voronoi').setData(data)
    } else {
      map.addSource('voronoi', {
        type: 'geojson',
        data: data
      })
      map.addLayer({
        id: 'voronoi-layer',
        type: 'fill',
        source: 'voronoi',
        paint: {
          'fill-color': '#1976d2',
          'fill-opacity': 0.3,
          'fill-outline-color': '#000'
        }
      })
    }
    
    // Hide camera layers during animation
    const cameraLayers = ['cameras', 'cameras-labels', 'cameras-commissioning-date']
    cameraLayers.forEach(layerID => {
      if(map.getLayer(layerID)) {
        map.setLayoutProperty(layerID, 'visibility', 'none')
      }
    })
    
    animation.value.date = year.toString()
    animation.value.content = `${data.properties.averageAreaKm2.toFixed(3)} km² par caméra en moyenne`
    
    year++
    if(year > 2023) {
      clearInterval(interval)
      setTimeout(() => {
        animation.value.show = false
        hideLegend.value = false
        slider.value.show = true
      }, 2000)
    }
  }, 800)
}

function startAnimation() {
  animation.value.show = true
  slider.value.show = false

  let value = 0
  const interval = setInterval(() => {
    slider.value.value = value
    const year = 2012 + Math.floor(value / 2)
    const month = value % 2 === 0 ? '01' : '07'
    animation.value.date = `${month}/${year}`
    animation.value.content = `${slider.value.cameraCount} caméras`
    value++
    if(value > 26) {
      clearInterval(interval)
      animation.value.show = false
      slider.value.show = true
    }
  }, 500)
}

watch(() => slider.value.value, (newValue) => {
  const year = 2012 + Math.floor(newValue / 2)
  const month = newValue % 2 === 0 ? '01' : '07'
  slider.value.date = `${month}/${year}`
  const cutoffDate = new Date(`${year}-${month}-01`)
  const filteredCameras = cameras.value.filter(camera => {
    const commissioningDate = new Date(camera.commissioning)
    return commissioningDate <= cutoffDate
  })
  
  let filter = ['in', ['get', 'id'], ['literal', filteredCameras.map(c => c.id)]]
  
  if (currentFilter.value) {
    let typeFilter
    if (currentFilter.value === 'habMairie') {
      typeFilter = ['==', ['get', 'habMairie'], true]
    } else {
      typeFilter = ['==', ['get', 'type'], currentFilter.value]
    }
    filter = ['all', filter, typeFilter]
  }
  
  const layers = ['cameras', 'cameras-labels', 'cameras-commissioning-date', 'cameras-heatmap']
  layers.forEach(layerID => map.setFilter(layerID, filter))

  slider.value.cameraCount = filteredCameras.length
})

watch(mapType, async (newType) => {
  const cameraLayers = ['cameras', 'cameras-labels', 'cameras-commissioning-date']
  if(newType === 'district2') {
    cameraLayers.forEach(layerID => map.setLayoutProperty(layerID, 'visibility', 'none'))

    const paris = await (await fetch('/paris.geojson')).json()
    
    // Create 500m x 500m grid
    const gridSize = 0.5 // in kilometers
    const bbox = [2.2242, 48.8156, 2.4699, 48.9022] // Paris bbox
    const options = { units: 'kilometers', mask: turf.polygon(paris.geometry.coordinates) }
    const grid = turf.hexGrid(bbox, gridSize, options)
    
    // Calculate camera counts for 2012 and 2023
    const startDate = new Date('2012-01-01')
    const endDate = new Date('2023-12-31')
    
    grid.features.forEach(cell => {
      const camerasIn2012 = cameras.value.filter(camera => {
      if(!camera.coords || !camera.commissioning) return false
      const commissioningDate = new Date(camera.commissioning)
      if(commissioningDate > startDate) return false
      const point = turf.point(camera.coords)
      return turf.booleanPointInPolygon(point, cell)
      })
      
      const camerasIn2023 = cameras.value.filter(camera => {
      if(!camera.coords || !camera.commissioning) return false
      const commissioningDate = new Date(camera.commissioning)
      if(commissioningDate > endDate) return false
      const point = turf.point(camera.coords)
      return turf.booleanPointInPolygon(point, cell)
      })
      
      cell.properties.count2012 = camerasIn2012.length
      cell.properties.count2023 = camerasIn2023.length
      cell.properties.evolution = camerasIn2023.length - camerasIn2012.length
    })
    
    // Use equal interval breaks for +1 to +33
    const breaks = [1, 5, 9, 13, 17, 21, 25, 29, 33]
    
    if(map.getSource('arrondissements')) {
      map.getSource('arrondissements').setData(grid)
    } else {
      map.addSource('arrondissements', {
      type: 'geojson',
      data: grid
      })

      map.addLayer({
      id: 'arrondissements-layer',
      type: 'fill',
      source: 'arrondissements',
      paint: {
        'fill-color': [
        'step',
        ['get', 'evolution'],
        '#f0f0f0',
        breaks[0], '#eff3ff',
        breaks[1], '#c6dbef',
        breaks[2], '#9ecae1',
        breaks[3], '#6baed6',
        breaks[4], '#4292c6',
        breaks[5], '#2171b5',
        breaks[6], '#08519c',
        breaks[7], '#08306b',
        breaks[8], '#041938'
        ],
        'fill-opacity': 0.7,
        'fill-outline-color': '#fff'
      }
      })
      
      // Add labels showing evolution
      map.addLayer({
      id: 'arrondissements-evolution-labels',
      type: 'symbol',
      source: 'arrondissements',
      layout: {
        'text-field': [
        'concat',
        '+',
        ['to-string', ['get', 'evolution']]
        ],
        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        'text-size': 12
      },
      paint: {
        'text-color': '#000',
        'text-halo-color': '#fff',
        'text-halo-width': 1
      }
      })
    }
    
    // Add legend
    const legendHTML = `
      <div style="background: white; padding: 10px; border-radius: 4px; border: 1px solid #ccc;">
      <div style="font-weight: 600; margin-bottom: 8px;">Évolution 2012-2023</div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #f0f0f0;"></div>
        <span>0</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #eff3ff;"></div>
        <span>1-4</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #c6dbef;"></div>
        <span>5-8</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #9ecae1;"></div>
        <span>9-12</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #6baed6;"></div>
        <span>13-16</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #4292c6;"></div>
        <span>17-20</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #2171b5;"></div>
        <span>21-24</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #08519c;"></div>
        <span>25-28</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <div style="width: 20px; height: 20px; background: #08306b;"></div>
        <span>29-32</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="width: 20px; height: 20px; background: #041938;"></div>
        <span>33+</span>
      </div>
      <i>en nombre de caméras</i>
      <br>
      <span>Carroyage de 500m x 500m</span>
      </div>
    `
    
    if(!document.querySelector('.evolution-legend')) {
      const legendDiv = document.createElement('div')
      legendDiv.className = 'evolution-legend'
      legendDiv.style.position = 'absolute'
      legendDiv.style.top = '80px'
      legendDiv.style.left = '20px'
      legendDiv.style.zIndex = '1'
      legendDiv.innerHTML = legendHTML
      document.querySelector('#map').appendChild(legendDiv)
    }
  }
  else if(newType === 'global') {
    if(map.getLayer('arrondissements-layer')) {
      map.removeLayer('arrondissements-layer')
    }
    if(map.getSource('arrondissements')) {
      map.removeSource('arrondissements')
    }
    cameraLayers.forEach(layerID => map.setLayoutProperty(layerID, 'visibility', 'visible'))
  }
  else if(newType === 'voronoi') {
    cameraLayers.forEach(layerID => map.setLayoutProperty(layerID, 'visibility', 'none'))
    
    // Create year selector if it doesn't exist
    if(!document.querySelector('.voronoi-year-selector')) {
      const selectorDiv = document.createElement('div')
      selectorDiv.className = 'voronoi-year-selector'
      selectorDiv.style.cssText = 'position: absolute; top: 80px; left: 20px; z-index: 1; background: white; padding: 10px; border-radius: 4px; border: 1px solid #ccc;'
      selectorDiv.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px;">
          <label for="voronoi-year" style="font-weight: 600;">Année :</label>
          <select id="voronoi-year" style="padding: 4px; font-size: 14px;">
            ${Array.from({length: 11}, (_, i) => 2013 + i).map(year => 
              `<option value="${year}">${year}</option>`
            ).join('')}
          </select>
        </div>
      `
      document.querySelector('#map').appendChild(selectorDiv)
      
      // Add event listener for year selector
      document.querySelector('#voronoi-year').addEventListener('change', (e) => {
        loadVoronoiForYear(e.target.value)
      })
    }
    
    // Load initial year (2023)
    loadVoronoiForYear(2023)
    
    async function loadVoronoiForYear(year) {
      try {
        const res = await fetch(`/voronoi/voronoi-cameras-${year}.geojson`)
        const data = await res.json()
        
        if(map.getSource('voronoi')) {
          map.getSource('voronoi').setData(data)
        } else {
          map.addSource('voronoi', {
            type: 'geojson',
            data: data
          })

          map.addLayer({
            id: 'voronoi-layer',
            type: 'fill',
            source: 'voronoi',
            paint: {
              'fill-color': '#1976d2',
              'fill-opacity': 0.3,
              'fill-outline-color': '#000'
            }
          })
        }

        // Calculate average cell size
        const validFeatures = data.features.filter(feature => feature && feature.geometry !== null)
        const cellAreas = validFeatures.map(feature => turf.area(feature))
        const avgArea = cellAreas.length > 0 ? cellAreas.reduce((a, b) => a + b, 0) / cellAreas.length : 0
        const avgSizeKm2 = (avgArea / 1000000).toFixed(3)
        
        console.log(`Average Voronoi cell size for ${year}: ${avgSizeKm2} km²`)
        
        // Display in UI
        dataDisplay.value = {
          show: true,
          content: `Statistiques des cellules de Voronoi (${year}) :\n- Nombre de cellules : ${data.features.length}\n- Cellules valides : ${validFeatures.length}\n- Superficie moyenne : ${avgSizeKm2} km²`
        }
      } catch(error) {
        console.error(`Error loading voronoi data for ${year}:`, error)
      }
    }
  }
  else if(newType === 'nearest') {
    const lines = cameras.value.filter(c => c.nearest).map(camera => {
      return {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [
            camera.coords,
            cameras.value.find(c => c.id === camera.nearest.id).coords
          ]
        },
        properties: {
          distance: camera.nearest.distance
        }
      }
    })

    map.addLayer({
      id: 'nearest-lines-layer',
      type: 'line',
      source: {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: lines
        }
      },
      paint: {
        'line-color': '#1976d2',
        'line-width': 2,
        'line-opacity': 0.7
      }
    })

    /* show stats about distances (total, average, max, min, in meters) */

    const distances = cameras.value.filter(c => c.nearest).map(c => c.nearest.distance * 1000)
    const totalDistance = distances.reduce((a, b) => a + b, 0)
    const averageDistance = totalDistance / distances.length
    const maxDistance = Math.max(...distances)
    const minDistance = Math.min(...distances)
    dataDisplay.value = {
      show: true,
      content: `Statistiques des distances entre chaque nouvelle caméra et la caméra la plus proche au moment de son installation :
- Nombre de caméras : ${distances.length}
- Distance totale : ${totalDistance.toFixed(2)} mètres
- Distance moyenne : ${averageDistance.toFixed(2)} mètres
- Distance maximale : ${maxDistance.toFixed(2)} mètres
- Distance minimale : ${minDistance.toFixed(2)} mètres`
    }

    /* comment faire l'évolution de la distance moyenne au fil des années */

    function getYear(dateString) {
      return new Date(dateString).getFullYear();
    }

    const byYear = {};

    cameras.value
      .filter(c => c.nearest)
      .forEach(c => {
        const year = getYear(c.commissioning);
        const dist = c.nearest.distance * 1000;
        if (!byYear[year]) byYear[year] = [];
        byYear[year].push(dist);
      });

    const yearlyStats = Object.keys(byYear)
      .filter(year => year < 2024)
      .sort()
      .map(year => {
        const arr = byYear[year];
        const total = arr.reduce((a, b) => a + b, 0);
        const avg = total / arr.length;
        return { year, average: avg, count: arr.length };
      })
    console.log(yearlyStats);

    dataDisplay.value.content += "\n\n" +
        "Évolution de la distance moyenne par année:\n" +
        yearlyStats
          .map(s => `${s.year} : ${s.average.toFixed(2)} m (n=${s.count})`)
          .join("\n")
    /* make a chart with d3js, with a title "Évolution de la distance moyenne entre chaque nouvelle caméra et la caméra la plus proche au moment de son installation (par année)" */

    const svgWidth = 600;
    const svgHeight = 300;
    const margin = { top: 20, right: 30, bottom: 30, left: 40 };
    const svg = d3.create("svg")
      .attr("width", svgWidth)
      .attr("height", svgHeight);

    const x = d3.scaleBand()
      .domain(yearlyStats.map(d => d.year))
      .range([margin.left, svgWidth - margin.right])
      .padding(0.1);
    const y = d3.scaleLinear()
      .domain([0, d3.max(yearlyStats, d => d.average)]).
      nice()
      .range([svgHeight - margin.bottom, margin.top]);
    svg.append("g")
      .attr("fill", "#1976d2")
      .selectAll("rect")
      .data(yearlyStats)
      .join("rect")
      .attr("x", d => x(d.year))
      .attr("y", d => y(d.average))
      .attr("height", d => y(0) - y(d.average))
      .attr("width", x.bandwidth());
    svg.append("g")
      .attr("transform", `translate(0,${svgHeight - margin.bottom})`)
      .call(d3.axisBottom(x).tickFormat(d3.format("d")))
      .attr("font-size", '12px');
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y))
      .attr("font-size", '12px');
    dataDisplay.value.content += "\n\n" +
      "Évolution de la distance moyenne entre chaque nouvelle caméra<br>et la caméra la plus procheau moment de son installation (mètres par année) :\n" +
      svg.node().outerHTML;

    const typeCounts = {};
    cameras.value.forEach(c => {
      if(!c.type) return;
      if(!typeCounts[c.type]) typeCounts[c.type] = 0;
      typeCounts[c.type]++;
    });

    /* bar chart of camera types */

    const typeData = Object.keys(typeCounts).map(type => ({
      type: type,
      count: typeCounts[type]
    }));

    const svg2Width = 600;
    const svg2Height = 300;
    const svg2 = d3.create("svg")
      .attr("width", svg2Width)
      .attr("height", svg2Height);
    const x2 = d3.scaleBand()
      .domain(typeData.map(d => d.type))
      .range([margin.left, svg2Width - margin.right])
      .padding(0.1);
    const y2 = d3.scaleLinear()
      .domain([0, d3.max(typeData, d => d.count)])
      .nice()
      .range([svg2Height - margin.bottom, margin.top]);
    svg2.append("g")
      .attr("fill", "#1976d2")
      .selectAll("rect")
      .data(typeData)
      .join("rect")
      .attr("x", d => x2(d.type))
      .attr("y", d => y2(d.count))
      .attr("height", d => y2(0) - y2(d.count))
      .attr("width", x2.bandwidth());
    svg2.append("g")
      .attr("transform", `translate(0,${svg2Height - margin.bottom}`)
      .call(d3.axisBottom(x2))
      .attr("font-size", '12px');
    svg2.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y2))
      .attr("font-size", '12px');
    dataDisplay.value.content += "\n\n" +
      "Répartition des types de caméras installées :\n" +
      svg2.node().outerHTML;
  }
  else if(newType === 'cluster') {
    /* do a carroyage of 500m x 500m and count cameras in each cell */
    const gridSize = 0.5 // in kilometers
    const bbox = [2.2242, 48.8156, 2.4699, 48.9022] // Paris bbox
    const grid = turf.squareGrid(bbox, gridSize, { units: 'kilometers' })
    grid.features.forEach(cell => {
      const pointsInCell = cameras.value.filter(camera => {
        if(!camera.coords) return false
        const point = turf.point(camera.coords)
        return turf.booleanPointInPolygon(point, cell)
      })
      cell.properties.cameraCount = pointsInCell.length
    })
    map.addSource('camera-grid', {
      type: 'geojson',
      data: grid
    })
    /* use chroma : chroma.scale('Purples') */
    const colorScale = chroma.scale('OrRd')
      .domain([0, Math.max(...grid.features.map(f => f.properties.cameraCount))])
      .colors(7)
      .map((c, i, a) => [
      i / (a.length - 1) * Math.max(...grid.features.map(f => f.properties.cameraCount)),
      c
      ]).flat()
    const fillColor = [
      'interpolate',
      ['linear'],
      ['get', 'cameraCount'],
      ...colorScale
    ]
    map.addLayer({
      id: 'camera-grid-layer',
      type: 'fill',
      source: 'camera-grid',
      paint: {
        'fill-color': fillColor,
        'fill-opacity': 1,
        'fill-outline-color': '#fff'
      }
    })
  }
  else if(newType === 'streets') {
    cameraLayers.forEach(layerID => map.setLayoutProperty(layerID, 'visibility', 'none'))
    /* do a buffer of 50 m around cameras */
    const buffers = cameras.value.filter(c => c.coords).map(camera => {
      const point = turf.point(camera.coords)
      return turf.buffer(point, 0.05, { units: 'kilometers' })
    })
    map.addLayer({
      id: 'streets-buffer-layer',
      type: 'fill',
      source: {
        type: 'geojson',
        data: turf.featureCollection(buffers)
      },
      paint: {
        'fill-color': '#1976d2',
        'fill-opacity': 0.3,
        'fill-outline-color': '#000'
      }
    })

    const ways = await (await fetch('/ways.geojson')).json()
    /* map.addLayer({
      id: 'streets-layer',
      type: 'line',
      source: {
        type: 'geojson',
        data: ways
      },
      paint: {
        'line-color': '#1976d2',
        'line-width': 1,
        'line-opacity': 0.5
      }
    }) */

    /* clip ways with buffers to get chunks of streets with cameras */

    const buffersMultiPolygon = turf.union(turf.featureCollection(buffers))
    const streetsWithCameras = ways.features.map(feature => {
      const clipped = turf.lineSplit(turf.lineString(feature), buffersMultiPolygon)
      if(clipped.features.length > 0) {
        return feature
      }
      return null
    }).filter(f => f !== null)

    return console.log(streetsWithCameras)

    map.addLayer({
      id: 'streets-with-cameras-layer',
      type: 'line',
      source: {
        type: 'geojson',
        data: []
      },
      paint: {
        'line-color': '#4caf50',
        'line-width': 2,
        'line-opacity': 0.8
      }
    })
  }
})

function openCam(coords) {
  window.open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coords[1]},${coords[0]}`)
}

function exportCam() {
  const json = JSON.stringify(camerasSource.value, null, 2)
  navigator.clipboard.writeText(json)
}

function zoomTo(coords) {
  map.flyTo({
    center: coords,
    zoom: 18,
    speed: 1.2
  })
}

const newCameraType = ref('')

watch(newCameraType, (newType) => {
  if(!newType) return
  nextCamera.value.type = newType
  nextCamera.value = camerasSource.value.find(c => c.source === 'pvpp' && !c.type && c.coords)
  nextTick(() => {
    newCameraType.value = ''
  })
})

let map
onMounted(async () => {
  map = new mapbox.Map({
    container: container.value,
    style: 'mapbox://styles/mapbox/light-v11',
    center: isMobile ? [2.3322, 48.8492] : [2.3522, 48.8592],
    zoom: isMobile ? 10.6 : 11.79,
    language: 'fr',
    /* maxBounds: [
      [1.5, 48.2],
      [3.8, 49.2]
    ] */
  })

  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && showInfoModal.value) {
      showInfoModal.value = false
    }
  })

  camerasSource.value = await fetch('/cameras-2025.json').then(res => res.json())
  cameras.value = camerasSource.value.filter(c => ['pvpp', 'field'].includes(c.source))

  nextCamera.value = cameras.value.find(c => !c.type && c.coords)

  /* map.addControl(new mapbox.NavigationControl())
  map.addControl(new mapbox.FullscreenControl())
  map.addControl(new mapbox.GeolocateControl({
    positionOptions: {
      enableHighAccuracy: true
    },
    trackUserLocation: true
  })) */
  map.addControl(new mapbox.ScaleControl({
    maxWidth: 80,
    unit: 'metric'
  }))

  map.on('load', () => {
    map.addSource('cameras', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: cameras.value.filter(camera => camera.coords).map(camera => {
          const c = {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: camera.coords
            },
            properties: {
              id: camera.id,
              number: camera.number,
              type: camera.type ? camera.type : 'undefined',
              address: camera.address,
              postalCode: camera.postalCode,
              habMairie: camera.habMairie
            }
          }
          if(camera.estimatedDate) c.properties.commissioningDate = `~ ${new Date(camera.commissioning).toLocaleDateString('fr-FR', { year: 'numeric', month: '2-digit' })}`
          else c.properties.commissioningDate = typeof camera.commissioning === 'number' ? camera.commissioning : camera.commissioning ? new Date(camera.commissioning).toLocaleDateString('fr-FR') : ''
          return c
        })
      }
    })
    map.addLayer({
      id: 'cameras',
      type: 'circle',
      source: 'cameras',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 0.1, 13, 3, 16, 8],
        'circle-color': [
          'match',
          ['get', 'type'],
          'dome', '#00f',
          'ptz5', '#f00',
          'ptzc', '#f00',
          'lampptz5', '#4db6ac',
          'ptz4p1', '#ffb74d',
          'anpr', '#ff8a65',
          'ptz5x2', '#00f',
          'undefined', '#000',
          '#bdbdbd'
        ],
        'circle-stroke-color': '#ba68c8',
        'circle-stroke-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, 0,
          11.9, 0,
          12, [
            'case',
            ['get', 'habMairie'],
            1.5,
            0
          ],
          16, [
            'case',
            ['get', 'habMairie'],
            3.5,
            0
          ]
        ]
      }
    })

    map.addLayer({
      id: 'cameras-heatmap',
      type: 'heatmap',
      source: 'cameras',
      maxzoom: 15,
      paint: {
        // increase weight as diameter breast height increases
        'heatmap-weight': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, 0,
          15, 1
        ],
        // increase intensity as zoom level increases
        'heatmap-intensity': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, 1,
          15, 3
        ],
        // assign color values be applied to points depending on their density
        'heatmap-color': [
          'interpolate',
          ['linear'],
          ['heatmap-density'],
          0, 'rgba(236,222,239,0)',
          0.2, 'rgb(208,209,230)',
          0.4, 'rgb(166,189,219)',
          0.6, 'rgb(103,169,207)',
          0.8, 'rgb(28,144,153)',
          1, 'rgb(1,108,89)'
        ],
        // increase radius as zoom increases
        'heatmap-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, 2,
          15, 20
        ],
        // decrease opacity to transition into the circle layer
        'heatmap-opacity': [
          'interpolate',
          ['linear'],
          ['zoom'],
          13, 1,
          15, 0
        ]
      },
      layout: {
        visibility: 'none'
      }
    })

    map.addLayer({
      id: 'cameras-labels',
      type: 'symbol',
      source: 'cameras',
      layout: {
        'text-field': '{number}',
        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 13, 8, 16, 12],
        'text-anchor': 'top',
        'text-offset': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, [0, 0.5],
          18, [0, 1]
        ],
        'icon-allow-overlap': true
      },
      paint: {
        'text-color': [
          'match',
          ['get', 'type'],
          'dome', '#00f',
          'ptz5', '#f00',
          'ptzc', '#f00',
          'lampptz5', '#4db6ac',
          'ptz4p1', '#ffb74d',
          'ptz5x2', '#00f',
          'undefined', '#000',
          '#bdbdbd'
        ],
        'text-halo-color': '#fff',
        'text-halo-width': 0.8
      },
      filter: ['!=', ['get', 'number'], null],
      minzoom: 13
    })
    map.addLayer({
      id: 'cameras-commissioning-date',
      type: 'symbol',
      source: 'cameras',
      layout: {
        'text-field': ['to-string', ['get', 'commissioningDate']],
        'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 13,
          6,
          16,
          10
        ],
        'text-anchor': 'bottom',
        'text-offset': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, [0, -0.5],
          18, [0, -1.5],
        ],
        'icon-allow-overlap': true
      },
      paint: {
        'text-color': '#666',
        'text-halo-color': '#fff',
        'text-halo-width': 0.8
      },
      minzoom: 15
    })
  })

  map.on('click', 'cameras', e => {
    const camera = cameras.value.find(camera => camera.number === e.features[0].properties.number)
    openCam(camera.coords)
  })
})
</script>

<style lang="scss" scoped>
header {
  display: none;
  position: absolute;
  top: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 1;
  padding: 1rem;
  background-image: linear-gradient(to bottom, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0.0));
  width: calc(100% - 2rem);

  h1 {
    width: fit-content;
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

.animation-title {
  position: absolute;
  top: 0;
  left: 0;
  margin: 20px;
  z-index: 1;
  display: flex;
  flex-flow: column nowrap;
  align-items: flex-start;
  padding: 12px;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  text-align: center;

  .year {
    font-size: 2.6rem;
    font-weight: 600;
  }

  .type {
    font-size: 1.5rem;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .content {
    font-size: 1.3rem;
    color: #333;
  }

  img {
    margin-top: 50px;
    max-width: 150px;
    max-height: 150px;
  }
}

#map {
  width: 100vw;
  height: 100vh;
}

.data {
  position: absolute;
  top: 0;
  left: 0;
  margin: 150px 10px;
  z-index: 1;
  background-color: #fff;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #ccc;
  max-width: 600px;
  max-height: 400px;
  overflow-y: auto;

  h2 {
    margin-top: 0;
  }
}

.slider {
  position: absolute;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  background-color: #fff;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  border: 1px solid #ccc;

  & > span {
    display: block;
    font-size: 0.9rem;
    color: #333;
    margin-bottom: 6px;
    user-select: none;
  }

  & > div {
    display: flex;
    align-items: center;
    gap: 12px;

    span {
      display: block;
      width: 70px;
      font-weight: 600;
      user-select: none;
    }

    .range {
      display: flex;
      flex-flow: column nowrap;

      input[type="range"] {
        width: 620px;
        height: 8px;
        background: transparent;
        outline: none;
      }

      datalist {
        display: flex;
        justify-content: space-between;
        padding: 0;
        margin: 0;
        width: 610px;
        margin-top: 8px;

        option {
          font-size: 0.7rem;
        }
      }
    }
  }
}

@media screen and (max-width: 768px) {
  h1 {
    font-size: 1.5rem;
  }

  .slider {
    & > div {
      span {
        display: none;
      }
      .range {
        input[type="range"] {
          width: 300px;
        }

        datalist {
          width: 310px;

          option {
            font-size: 0.5rem;
          }
        }
      }
    }
  }
  
}

footer {
  position: absolute;
  bottom: 0;
  right: 0;
  margin: 20px;
  z-index: 1;
  padding: 1rem;/* 
  border: 1px solid #ccc; */
  border-radius: 8px;/* 
  background-color: #fff; */
  backdrop-filter: blur(10px);

  .title {
    display: flex;
    align-items: center;
    font-weight: 600;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  ul {
    list-style: none;
    padding: 0;

    li {
      display: flex;
      align-items: center;
      margin: 0.5rem 0;
      cursor: pointer;
      user-select: none;
      
      &.selected {
        font-weight: 600;
      }

      .circle {
        display: inline-block;
        width: 1rem;
        height: 1rem;
        border-radius: 50%;
        margin-right: 0.5rem;
      }

      .dome {
        background-color: #00f;
      }

      .ptz5 {
        background-color: #f00;
      }

      .lampptz5 {
        background-color: #4db6ac;
      }

      .ptz4p1 {
        background-color: #ffb74d;
      }

      .anpr {
        background-color: #ff8a65;
      }

      .hab-mairie {
        border-color: #ba68c8;
        border-width: 2px;
        border-style: solid;
      }

      .undefined {
        background-color: #bdbdbd;
      }
    }
  }

  .heatmap-toggle {
    display: block;
    margin: 8px 0;
  }

  .show-itinerary {
    i {
      vertical-align: middle;
      margin-right: 6px;
      font-size: 1.2rem;
    }
  }
}

.categorize {
  position: absolute;
  bottom: 80px;
  left: 20px;
  display: flex;
  flex-flow: column nowrap;
  align-items: flex-start;
  z-index: 2;
  background-color: #fff;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #ccc;
  gap: 8px;

  span {
    width: 300px;
  }

  div {
    display: flex;
    flex-flow: row nowrap;
    gap: 12px;
  }
}

.itinerary {
  position: absolute;
  top: 20px;
  right: 50px;
  display: flex;
  flex-flow: column nowrap;
  align-items: flex-start;
  z-index: 2;
  background-color: #fff;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #ccc;
  gap: 8px;

  .title {
    font-weight: 600;
  }

  .field {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: 12px;

    label {
      width: 40px;
      font-weight: 600;
    }

    input {
      font-size: 0.9rem;
      width: 200px;
    }
  }

  .results {
    max-height: 200px;
    overflow-y: auto;
    width: 100%;

    .result {
      width: 275px;
      white-space: nowrap;
      overflow-x: scroll;
      padding: 6px;
      border-bottom: 1px solid #eee;
      cursor: pointer;

      &:hover {
        background-color: #f5f5f5;
      }
    }
  }

  .camera-count {
    display: block;
    font-size: 1.2rem;
    font-weight: 600;
    margin-top: 6px;
  }

  .type {
    display: block;
    margin-right: 12px;
    font-size: 0.9rem;
    color: #333;
  }
}

.more-info {
  position: absolute;
  bottom: 45px;
  left: 20px;
  z-index: 1;
  background-color: #fff;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid #ccc;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.infos {
  figure {
    margin: 12px 0;
    width: 100%;

    img {
      width: 75%;
      border: 1px solid #ccc;
      border-radius: 4px;
    }

    figcaption {
      font-size: 0.9rem;
      font-style: italic;
      color: #666;
      margin-top: 4px;
    }
  }

  .types {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: 24px;
    margin: 12px 0;

    .type {
      display: flex;
      flex-flow: column nowrap;
      align-items: center;
      gap: 6px;

      img {
        height: 150px;
        width: auto;
        max-width: 150px;
        border: 1px solid #ccc;
        padding: 12px;
        border-radius: 4px;
      }

      .name {
        text-align: center;
        font-size: 0.9rem;
        font-weight: 600;
        color: #333;
      }

      .count {
        font-size: 0.9rem;
        color: #666;
      }
    }
  }
}

@media screen and (max-width: 768px) {
  .infos figure img {
    width: 100%;
  }
}

.credits {
  display: block;
  margin-top: 6px;
  font-size: 0.9rem;
  color: #333;
}
</style>