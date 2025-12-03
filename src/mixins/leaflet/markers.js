import L from 'leaflet'
import HTTP from '@/api/http'

export default {
  methods: {
    addMarker() {
      const obj = {
        id: this.sensorMarker.id,
        jdata: {
          ...this.sensorMarker.jdata,
          latlng: this.latlng,
          url: this.leaflet.objUrl.url
        }
      }

      HTTP.put('tsensors', obj).then(response => {
        this.$store.commit('PUT_ITEM', obj)
        this.leaflet.markers.push({
          id: this.sensorMarker.id,
          latlng: this.latlng,
          name: this.sensorMarker.name,
          draggable: true,
          url: this.leaflet.objUrl.url
        })
        this.leaflet.mapMenu = false
        this.sensorMarker = {}
      })
    },
    removeMarker() {
      const findSensor = this.getDicts('tsensors').find(
        sensor => sensor.id === this.sensorMarker.id
      )

      HTTP.put('tsensors', {
        id: findSensor.id,
        jdata: {
          ...findSensor.jdata,
          latlng: null
        }
      }).then(response => {
        this.$store.commit('PUT_ITEM', {
          id: findSensor.id,
          jdata: {
            ...findSensor.jdata,
            latlng: null
          }
        })
        this.leaflet.markers = this.leaflet.markers.filter(marker => marker.id !== findSensor.id)
        this.leaflet.mapMenuRemove = false
        this.sensorMarker = {}
      })
    },
    putSensorMarker(e, marker) {
      const findSensor = this.getDicts('tsensors').find(sensor => sensor.id === marker.id)

      HTTP.put('tsensors', {
        id: marker.id,
        jdata: {
          ...findSensor.jdata,
          latlng: this.latlng,
          url: this.leaflet.objUrl.url
        }
      })
    },
    setMarkerColor(color, className = '') {
      return new L.Icon({
        iconUrl: `https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
        className
      })
    },
    setMarkerIcon(id) {
      const findMarker = this.leaflet.markers.find(marker => marker.id === id)

      this.leaflet.markers.forEach(marker => {
        marker.icon = this.setMarkerColor('violet', '')
      })

      findMarker.icon = this.setMarkerColor('yellow', 'animate__marker')
    }
  }
}
