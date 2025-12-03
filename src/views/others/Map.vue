<template>
  <v-layout class="posr" fill-height>
    <l-map
      ref="map"
      :zoom="zoom"
      :center="center"
      style="height: 100%; position: absolute; width: 100%"
    >
      <l-tile-layer :url="url"></l-tile-layer>
    </l-map>
  </v-layout>
</template>

<script>
import {LMap, LTileLayer} from 'vue2-leaflet'

export default {
  components: {
    LMap,
    LTileLayer
  },

  data() {
    return {
      map: null,
      url: 'http://{s}.tile.osm.org/{z}/{x}/{y}.png',
      zoom: 3,
      center: [47.41322, -1.219482]
    }
  },

  mounted() {
    this.$nextTick(() => {
      this.map = this.$refs.map.mapObject
    })
  }
}
</script>
