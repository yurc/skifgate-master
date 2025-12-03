<!-- Карта для жкх с датчиками, которые можно передвигать -->

<template>
  <v-flex md12>
    <v-layout>
      <l-map
        ref="map"
        style="height: calc(100vh - 70px); position: absolute; top: 35px; width: 100%"
        :zoom="0"
        :min-zoom="-1"
        :max-zoom="1"
        :crs="options.crs"
        :options="options"
        @contextmenu="showMapMenu"
      >
        <l-image-overlay
          :url="leaflet.objUrl.url"
          :bounds="[
            [0, 0],
            [757, 1024]
          ]"
        />
        <l-marker
          v-for="marker in leaflet.markers"
          class="animate__marker"
          :ref="marker.id"
          :key="marker.id"
          :lat-lng="marker.latlng"
          :draggable="marker.draggable"
          :icon="marker.icon"
          :options="marker"
          @move="updatePosition($event)"
          @moveend="putSensorMarker($event, marker)"
          @contextmenu="showMapMenuRemove($event, marker)"
          @click="showMapMenuCard($event, marker)"
        >
          <l-tooltip
            :options="{permanent: true, sticky: false}"
            :content="updateTestContent(marker)"
          ></l-tooltip>
        </l-marker>
      </l-map>

      <v-menu
        :close-on-content-click="false"
        :nudge-right="margin.x"
        :nudge-bottom="margin.y"
        v-model="leaflet.mapMenu"
      >
        <v-card>
          <v-btn :disabled="!filterSensors.length" class="ma-0" @click="addMarker"
            >Добавить метку</v-btn
          >
          <v-select
            v-if="filterSensors.length"
            class="px-2"
            return-object
            :items="filterSensors"
            item-value="id"
            item-text="name"
            v-model="sensorMarker"
          ></v-select>
        </v-card>
      </v-menu>

      <v-menu
        :close-on-content-click="false"
        :nudge-right="margin.x"
        :nudge-bottom="margin.y"
        v-model="leaflet.mapMenuRemove"
      >
        <v-card>
          <v-layout column>
            <v-btn class="ma-0" @click="removeMarker">Удалить метку</v-btn>
            <v-btn
              class="ma-0"
              :to="`/dictionary/tsensors/sensor_${sensorMarker.id}`"
              @click="leaflet.mapMenuRemove = false"
              >Перейти к датчику</v-btn
            >
          </v-layout>
        </v-card>
      </v-menu>

      <v-menu
        :close-on-content-click="false"
        :close-on-click="false"
        absolute
        :nudge-right="clientWidth - 300"
        :nudge-top="-45"
        :min-width="250"
        v-model="leaflet.mapMenuCard"
      >
        <v-card style="background: rgba(255, 255, 255, .4)" class="px-3">
          <v-layout column>
            <v-layout align-center justify-space-between>
              <h3 class="mx-auto">{{ sensorMarker.name }}</h3>
              <v-btn icon small @click="leaflet.mapMenuCard = false">
                <v-icon v-text="'$vuetify.icons.material_close'"></v-icon>
              </v-btn>
            </v-layout>
            <p class="my-1">Описание: {{ sensorMarker.text }}</p>
            <p class="my-1">
              Терминал: {{ sensorMarker.name_terminal }}
              <v-btn
                icon
                small
                class="blue_custom--text my-0"
                @click="leaflet.mapMenuCard = false"
                :to="`/dictionary/terminals/terminal_${sensorMarker.id_terminal}`"
              >
                <v-icon v-text="'$vuetify.icons.material_arrow_forward'"></v-icon>
              </v-btn>
            </p>
            <p class="my-1">
              Датчик: {{ sensorMarker.name_sensor }}
              <v-btn
                icon
                small
                class="blue_custom--text my-0"
                @click="leaflet.mapMenuCard = false"
                :to="`/dictionary/sensors/sensor_${sensorMarker.id_sensor}`"
              >
                <v-icon v-text="'$vuetify.icons.material_arrow_forward'"></v-icon>
              </v-btn>
            </p>
            <p class="my-1">
              Объект: {{ sensorMarker.name_unit }}
              <v-btn
                icon
                small
                class="blue_custom--text my-0"
                @click="leaflet.mapMenuCard = false"
                :to="`/dictionary/units/unit_${sensorMarker.id_unit}`"
              >
                <v-icon v-text="'$vuetify.icons.material_arrow_forward'"></v-icon>
              </v-btn>
            </p>
            <v-btn class="blue_custom white--text" style="opacity: .9" @click="updateViewToMarker"
              >Перейти к датчику</v-btn
            >
          </v-layout>
        </v-card>
      </v-menu>

      <v-menu
        :close-on-content-click="false"
        :close-on-click="false"
        :nudge-right="clientWidth - 350"
        :nudge-bottom="clientHeight"
        :min-width="250"
        v-model="leaflet.mapMenuLayers"
      >
        <v-card style="background: rgba(255, 255, 255, .4)" class="px-3">
          <v-layout align-center column>
            <h2 class="mx-auto">Слои</h2>
            <v-select
              :items="leaflet.mapLayers"
              item-value="url"
              item-text="name"
              return-object
              v-model="leaflet.objUrl"
            >
            </v-select>
          </v-layout>
        </v-card>
      </v-menu>
    </v-layout>
  </v-flex>
</template>

<script>
import {
  LMap,
  LTileLayer,
  LMarker,
  LPolyline,
  LLayerGroup,
  LTooltip,
  LPopup,
  LControlZoom,
  LControlAttribution,
  LControlScale,
  LControlLayers,
  LImageOverlay
} from 'vue2-leaflet'
import L from 'leaflet'
import {mapGetters} from 'vuex'
import HTTP from '@/api/http'
import menus from '@/mixins/leaflet/menus'
import markers from '@/mixins/leaflet/markers'
import pSocket from '@/mixins/pSocket'

export default {
  components: {
    LMap,
    // LTileLayer,
    LMarker,
    // LPolyline,
    // LLayerGroup,
    LTooltip,
    // LPopup,
    // LControlZoom,
    // LControlAttribution,
    // LControlScale,
    // LControlLayers,
    LImageOverlay
  },

  mixins: [pSocket, menus, markers],

  mqtt: {
    DATA(data, topic) {
      console.log(data)
    },
    'INFO:MP': function(data, topic) {
      console.log(data)
    }
  },

  data() {
    return {
      map: null,
      leaflet: {
        markers: [],
        mapMenu: false,
        mapMenuRemove: false,
        mapMenuCard: false,
        mapMenuLayers: false,
        objUrl: {
          name: 'Офис 1',
          url: 'https://www.villa-kzn.com/images/office/%20.jpg'
        },
        mapLayers: [
          {
            name: 'Офис 1',
            url: 'https://www.villa-kzn.com/images/office/%20.jpg'
          },
          {
            name: 'Офис 2',
            url: 'http://literature-edu.ru/pars_docs/refs/2/1128/1128_html_73ecc3d5.jpg'
          }
        ]
      },
      options: {
        crs: L.CRS.Simple,
        zoomControl: false
      },
      latlng: [],
      sensorMarker: {},
      id_marker: '',
      margin: {
        x: 0,
        y: 0
      },
      clientWidth: null,
      clientHeight: null,
      onlineTerms: []
    }
  },
  computed: {
    filterSensors() {
      return this.getDicts('tsensors').filter(sensor => {
        if (sensor.jdata && sensor.jdata.latlng && sensor.jdata.latlng.length) {
          return false
        }
        return true
      })
    },
    ...mapGetters(['getDicts'])
  },

  watch: {
    id_marker(id) {
      this.setMarkerIcon(id)
    },
    'leaflet.objUrl': function(value) {
      this.pushMarkersInArray()
    }
  },
  created() {
    this.initMap()
    this.$mqtt.subscribe(`DATA`)
    this.$mqtt.subscribe(`INFO:MP`)
  },
  mounted() {
    this.$nextTick(() => {
      this.map = this.$refs.map.mapObject
    })

    this.leaflet.mapMenuLayers = true
  },

  methods: {
    onMessage(e) {
      console.log(e)
      // const json = JSON.parse(e.data)
      // const key = Object.keys(json)[0]
      // console.log(json)
      const {data} = e
      if (/^CONNECT/.test(data)) {
        this.setTerminal(data, 'online')
      } else if (/^DISCONNECT/.test(data)) {
        this.setTerminal(data, 'offline')
      } else {
        HTTP.post('key_redis', {
          key: `SENSORS:${e.data}`
        }).then(response => {
          const {data: data_sensor} = response
          const key = data.replace(/@\w+/, '')

          // for (const sensor in data) {
          //   this.getDicts('tsensors')
          //     .filter(link => link.id_terminal === key && link.id_sensor === sensor)
          //     .forEach((link) => {
          //       this.$set(link, 'value', parseFloat(data[sensor]).toFixed(2))
          //       const findMarker = this.leaflet.markers.find(marker => marker.id === link.id)
          //       if (!findMarker) return
          //       if (this.id_marker === findMarker.id) {
          //         findMarker.icon = this.setMarkerColor('yellow', 'animate__marker')
          //       } else if (link.value >= 27) {
          //         findMarker.icon = this.setMarkerColor('red')
          //       } else {
          //         findMarker.icon = this.setMarkerColor('violet')
          //       }
          //     })
          // }
        })
      }
    },
    setTerminal(json, status) {
      const id = json.replace(/(CONNECT|DISCONNECT):/, '')
      const findTerminal = this.getDicts('terminals').find(terminal => terminal.id === id)
      if (status === 'online' && !this.onlineTerms.includes(findTerminal.id)) {
        this.onlineTerms.push(findTerminal.id)
      } else if (status === 'offline') {
        this.onlineTerms = this.onlineTerms.filter(terminal => terminal.id !== findTerminal.id)
      }
    },
    async initMap() {
      const {data} = await HTTP.post('key_redis', {
        set: 'CONNECT:MP'
      })
      if (data.length) {
        this.onlineTerms = data
      }
      this.pushMarkersInArray()

      setTimeout(() => {
        this.map.setView([380, 500])
      }, 0)

      this.getClientPositions()

      window.addEventListener('resize', e => {
        this.getClientPositions()
      })
    },
    updateTestContent(marker) {
      const findTerminalSensor = this.getDicts('tsensors').find(link => link.id === marker.id)
      const findTerminal = this.getDicts('terminals').find(
        terminal => terminal.id === findTerminalSensor.id_terminal
      )
      const findSensor = this.getDicts('sensors').find(
        sensor => sensor.id === findTerminalSensor.id_sensor
      )
      if (!findSensor) return null
      const {formula} = findSensor.jdata
      let title

      switch (formula) {
        case 'pwr_in':
        case 'ain1':
        case 'ain2':
          title = `<h3>${findTerminalSensor.value || 0} В</h3>`
          break
        case 'ctemp':
          title = `<h3>${findTerminalSensor.value || 0} &#8451;</h3>`
          break
        default:
          title = `<h3>${findTerminalSensor.value || 0}</h3>`
      }

      if (!this.onlineTerms.includes(findTerminal.id)) {
        title = '--'
      }

      return `<div style="display: flex; flex-direction: column; align-items: center; background-color: transparent; width: auto; height: auto;">
        ${title}
      </div>`
    },
    getClientPositions() {
      this.clientWidth = document.scrollingElement.clientWidth
      this.clientHeight = document.scrollingElement.clientHeight - 150
    },
    updatePosition(e) {
      this.latlng = [e.latlng.lat, e.latlng.lng]
    },
    updateViewToMarker() {
      const {latlng} = this.sensorMarker
      this.map.setView(latlng)
    }
  }
}
</script>
