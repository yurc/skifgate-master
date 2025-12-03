<template>
  <div class="posr">
    <img :src="getImageUrl(icon)" alt="" />
    <input type="text" :readonly="readonly" class="consumption__input" />
    <v-btn icon small class="consumption__edit">
      <img src="@/assets/consumption/edit.svg" @click="readonly = !readonly" alt="" />
    </v-btn>
  </div>
</template>

<script>
export default {
  props: {
    icon: {
      type: String,
      default: ''
    }
  },

  data() {
    return {
      readonly: true
    }
  },

  methods: {
    getImageUrl(icon) {
      const images = require.context('@/assets/consumption', false, /\.svg$/)
      return images(`./${icon}.svg`)
    }
  }
}
</script>
